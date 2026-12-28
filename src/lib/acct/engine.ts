// Pure accounting logic for the demo: billing periods, source roll-ups, billing preview,
// document status, aging and the conceptual double-entry journal. Nothing here calls out.
import { CAMPAIGNS, CYCLE_LABEL, DATA_START, NETWORKS, baseEvents, campaignById } from "./data";
import {
  addDays,
  diffDays,
  endOfMonth,
  maxDate,
  minDate,
  parts,
  round2,
  startOfMonth,
  ymd,
} from "./dates";
import type {
  Buyer,
  Cycle,
  DemoState,
  Doc,
  DocLine,
  JournalEntry,
  Memo,
  NetworkId,
  Partner,
  PreviewRow,
  Publisher,
  Side,
  SourceEvent,
  Terms,
} from "./types";

export function termsLabel(t: Terms | null): string {
  return t ? `${CYCLE_LABEL[t.cycle]} · Net ${t.netDays}` : "Needs terms";
}
export function fxRate(state: DemoState, cur: string): number {
  const row = state.settings.lists["currencies"]?.find((r) => r["code"] === cur);
  const n = Number(row?.["rate"]);
  return Number.isFinite(n) && n > 0 ? n : 1;
}
export function toBase(state: DemoState, amount: number, cur: string): number {
  return amount / fxRate(state, cur);
}
export function taxRateFor(state: DemoState, code: string): number {
  const row = state.settings.lists["taxCodes"]?.find((r) => r["code"] === code);
  const n = Number(row?.["rate"]);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
export function entityName(state: DemoState, id: string): string {
  return state.settings.lists["entities"]?.find((r) => r["id"] === id)?.["name"] ?? id;
}
export function findPartner(state: DemoState, id: string): Partner | undefined {
  return state.publishers.find((p) => p.id === id) ?? state.buyers.find((b) => b.id === id);
}
export function partnersFor(state: DemoState, side: Side): Partner[] {
  return side === "AP" ? state.publishers : state.buyers;
}

/* ---------- Periods ---------- */

/** The calendar period of a billing cycle that contains `date`. */
export function basePeriod(cycle: Cycle, date: string, biweeklyAnchor: string) {
  if (cycle === "weekly") {
    const start = addDays(date, -((parts(date).dow + 6) % 7)); // Monday
    return { start, end: addDays(start, 6) }; // Sunday
  }
  if (cycle === "biweekly") {
    const n = Math.floor(diffDays(date, biweeklyAnchor) / 14);
    const start = addDays(biweeklyAnchor, n * 14);
    return { start, end: addDays(start, 13) };
  }
  if (cycle === "semimonthly") {
    const p = parts(date);
    return p.d <= 15
      ? { start: ymd(p.y, p.m, 1), end: ymd(p.y, p.m, 15) }
      : { start: ymd(p.y, p.m, 16), end: endOfMonth(date) };
  }
  return { start: startOfMonth(date), end: endOfMonth(date) };
}

/**
 * Close, issue and due dates of a period. Frequency and net days are independent:
 * the period closes the day after it ends, the document is issued on the close date,
 * and the due date counts net days from the configured anchor.
 */
export function computeDates(terms: Pick<Terms, "netDays" | "anchor">, end: string) {
  const close = addDays(end, 1);
  const issue = close;
  const due = terms.anchor === "issue_date" ? addDays(issue, terms.netDays) : addDays(end, terms.netDays);
  return { close, issue, due };
}

export interface Period {
  start: string;
  end: string;
  close: string;
  issue: string;
  due: string;
  terms: Terms;
  clipped: boolean;
}

export function termVersions(p: Pick<Partner, "terms" | "termsHistory">): Terms[] {
  const all = [...p.termsHistory, ...(p.terms ? [p.terms] : [])];
  return all.sort((a, b) => (a.effectiveDate < b.effectiveDate ? -1 : 1));
}

/** Periods overlapping [from, to], cut at the date a new terms version takes effect. */
export function partnerPeriods(
  p: Pick<Partner, "terms" | "termsHistory">,
  from: string,
  to: string,
  biweeklyAnchor: string,
): Period[] {
  const vs = termVersions(p);
  const out: Period[] = [];
  vs.forEach((v, i) => {
    const next = vs[i + 1];
    const vEnd = next ? addDays(next.effectiveDate, -1) : null;
    let cursor = maxDate(v.effectiveDate, from);
    const limit = vEnd ? minDate(vEnd, to) : to;
    let guard = 0;
    while (cursor <= limit && guard++ < 400) {
      const bp = basePeriod(v.cycle, cursor, biweeklyAnchor);
      const start = maxDate(bp.start, v.effectiveDate);
      const end = vEnd && bp.end > vEnd ? vEnd : bp.end;
      out.push({
        start,
        end,
        ...computeDates(v, end),
        terms: v,
        clipped: start !== bp.start || end !== bp.end,
      });
      cursor = addDays(end, 1);
    }
  });
  return out;
}

/* ---------- Source events ---------- */

interface EventIndex {
  byPublisher: Map<string, SourceEvent[]>;
  byBuyer: Map<string, SourceEvent[]>;
  all: SourceEvent[];
  dupes: Map<string, number>;
}
const indexCache = new WeakMap<DemoState, EventIndex>();

/** Imported events up to the as-of date, de-duplicated by unique event ID across networks. */
export function eventIndex(state: DemoState): EventIndex {
  const hit = indexCache.get(state);
  if (hit) return hit;
  const seen = new Map<string, SourceEvent>();
  const dupes = new Map<string, number>();
  for (const e of [...baseEvents(), ...state.lateEvents]) {
    if (e.date > state.asOf) continue;
    if (seen.has(e.id)) dupes.set(e.id, (dupes.get(e.id) ?? 0) + 1);
    else seen.set(e.id, e);
  }
  const all = [...seen.values()];
  const byPublisher = new Map<string, SourceEvent[]>();
  const byBuyer = new Map<string, SourceEvent[]>();
  const push = (m: Map<string, SourceEvent[]>, k: string, e: SourceEvent) => {
    const list = m.get(k);
    if (list) list.push(e);
    else m.set(k, [e]);
  };
  for (const e of all) {
    push(byPublisher, e.publisherId, e);
    const b = campaignById(e.campaignId)?.buyerId;
    if (b) push(byBuyer, b, e);
  }
  const idx = { byPublisher, byBuyer, all, dupes };
  indexCache.set(state, idx);
  return idx;
}

export interface Rollup {
  lines: DocLine[];
  gross: number;
  reversed: number;
  net: number;
  held: number;
  eventCount: number;
  duplicates: number;
}

/**
 * Buyer side uses gross billable approved revenue. Publisher side uses the approved publisher
 * payout only, never revenue or profit. Held and disputed amounts are excluded and flagged.
 */
export function rollup(
  state: DemoState,
  side: Side,
  partnerId: string,
  start: string,
  end: string,
  currency: string,
): Rollup {
  const idx = eventIndex(state);
  const fx = fxRate(state, currency);
  const list = (side === "AP" ? idx.byPublisher : idx.byBuyer).get(partnerId) ?? [];
  const groups = new Map<string, DocLine>();
  let gross = 0;
  let reversed = 0;
  let held = 0;
  let eventCount = 0;
  let duplicates = 0;
  for (const e of list) {
    if (e.date < start || e.date > end) continue;
    const amount = (side === "AP" ? e.payout : e.revenue) * fx;
    eventCount++;
    duplicates += idx.dupes.get(e.id) ?? 0;
    if (e.status === "held" || e.status === "disputed") {
      held += amount;
      continue;
    }
    gross += amount;
    if (e.status === "reversed") {
      reversed += amount;
      continue;
    }
    const camp = campaignById(e.campaignId);
    const k = `${e.network}|${e.campaignId}`;
    const g = groups.get(k);
    if (g) {
      g.qty += 1;
      g.amount += amount;
    } else {
      groups.set(k, {
        description: `${NETWORKS[e.network].name} · ${camp?.name ?? e.campaignId}`,
        network: e.network,
        campaign: camp?.name ?? null,
        trafficType: camp?.trafficType ?? null,
        qty: 1,
        rate: 0,
        amount,
      });
    }
  }
  const lines = [...groups.values()].map((l) => {
    const amount = round2(l.amount);
    return { ...l, amount, rate: round2(amount / l.qty) };
  });
  const net = round2(lines.reduce((s, l) => s + l.amount, 0));
  return {
    lines,
    gross: round2(net + reversed),
    reversed: round2(reversed),
    net,
    held: round2(held),
    eventCount,
    duplicates,
  };
}

/* ---------- Billing preview ---------- */

export function idemKey(
  entityId: string,
  partnerId: string,
  side: Side,
  start: string,
  end: string,
  currency: string,
): string {
  return [entityId, partnerId, side, start, end, currency].join("|");
}

const previewCache = new WeakMap<DemoState, PreviewRow[]>();

export function previewRows(state: DemoState): PreviewRow[] {
  const hit = previewCache.get(state);
  if (hit) return hit;
  const rows: PreviewRow[] = [];
  const byKey = new Map<string, Doc>();
  for (const d of state.docs) if (d.idemKey && d.status !== "void") byKey.set(d.idemKey, d);

  const build = (side: Side, p: Partner) => {
    if (!p.terms) {
      const r = rollup(state, side, p.id, DATA_START, state.asOf, "USD");
      rows.push({
        key: `${p.id}|${side}|none`, side, partnerId: p.id, partnerName: p.name, entityId: p.entityId,
        currency: "USD", start: null, end: null, close: null, issue: null, due: null,
        termsLabel: "Needs terms", terms: null, gross: r.gross, adjustments: -r.reversed, held: r.held,
        net: r.net, taxRate: 0, tax: 0, total: r.net, eventCount: r.eventCount, duplicates: r.duplicates,
        lines: r.lines, status: "skipped", reason: "Missing payment terms – generation skipped",
        reasonCode: "terms", docId: null, clipped: false,
      });
      return;
    }
    for (const per of partnerPeriods(p, DATA_START, state.asOf, state.settings.biweeklyAnchor)) {
      if (per.end < DATA_START) continue;
      const cur = per.terms.currency;
      const r = rollup(state, side, p.id, per.start, per.end, cur);
      const key = idemKey(p.entityId, p.id, side, per.start, per.end, cur);
      const taxRate = side === "AR" ? taxRateFor(state, p.taxCode) : 0;
      const tax = round2((r.net * taxRate) / 100);
      const doc = byKey.get(key);
      let status: PreviewRow["status"] = "ready";
      let reason: string | null = null;
      let reasonCode: string | null = null;
      const skip = (code: string, text: string) => {
        status = "skipped";
        reasonCode = code;
        reason = text;
      };
      const unmapped = p.networks.find((n) => !n.mapped);
      const stale = p.networks.find(
        (n) => state.sync[n.network].stale && state.sync[n.network].lastSync < per.close,
      );
      if (doc) status = "generated";
      else if (state.asOf < per.close) status = "open";
      else if (p.kind === "buyer" && p.billingType === "prepaid")
        skip("prepaid", "Prepaid – usage draws down the deposit, no invoice");
      else if (p.kind === "publisher" && p.complianceHold) skip("hold", "Compliance hold on publisher");
      else if (unmapped) skip("mapping", `Unresolved ${NETWORKS[unmapped.network].name} mapping`);
      else if (stale)
        skip("stale", `Stale ${NETWORKS[stale.network].name} sync – data does not cover the cutoff`);
      else if (r.net <= 0)
        skip("none", side === "AR" ? "No approved revenue in period" : "No approved payout in period");
      else if (p.kind === "publisher" && r.net < p.minPayout)
        skip("min", "Below minimum payout threshold");
      rows.push({
        key, side, partnerId: p.id, partnerName: p.name, entityId: p.entityId, currency: cur,
        start: per.start, end: per.end, close: per.close, issue: per.issue, due: per.due,
        termsLabel: termsLabel(per.terms), terms: per.terms, gross: r.gross, adjustments: -r.reversed,
        held: r.held, net: r.net, taxRate, tax, total: round2(r.net + tax), eventCount: r.eventCount,
        duplicates: r.duplicates, lines: r.lines, status, reason, reasonCode, docId: doc?.id ?? null,
        clipped: per.clipped,
      });
    }
  };
  state.publishers.forEach((p) => build("AP", p));
  state.buyers.forEach((b) => build("AR", b));
  previewCache.set(state, rows);
  return rows;
}

/** The open period that contains the as-of date, with the amount accrued so far. */
export function currentCycle(state: DemoState, p: Partner) {
  if (!p.terms) return null;
  const side: Side = p.kind === "publisher" ? "AP" : "AR";
  const per = partnerPeriods(p, state.asOf, state.asOf, state.settings.biweeklyAnchor).find(
    (x) => x.start <= state.asOf && x.end >= state.asOf,
  );
  if (!per) return null;
  const r = rollup(state, side, p.id, per.start, per.end, per.terms.currency);
  return { period: per, rollup: r };
}

export function lastGeneratedEnd(state: DemoState, partnerId: string): string | null {
  let last: string | null = null;
  for (const d of state.docs) {
    if (d.partnerId !== partnerId || d.status === "void" || !d.periodEnd || !d.idemKey) continue;
    if (!last || d.periodEnd > last) last = d.periodEnd;
  }
  return last;
}

/* ---------- Documents ---------- */

const memoCache = new WeakMap<Memo[], Map<string, Memo[]>>();
export function memosFor(state: DemoState, docId: string): Memo[] {
  let m = memoCache.get(state.memos);
  if (!m) {
    m = new Map();
    for (const memo of state.memos) {
      const list = m.get(memo.docId);
      if (list) list.push(memo);
      else m.set(memo.docId, [memo]);
    }
    memoCache.set(state.memos, m);
  }
  return m.get(docId) ?? [];
}

export type DocKey = "draft" | "pending_review" | "issued" | "partial" | "paid" | "void";
export interface DocView {
  key: DocKey;
  label: string;
  overdue: boolean;
  daysPastDue: number;
  paid: number;
  memoNet: number;
  balance: number;
}
export function docView(state: DemoState, d: Doc): DocView {
  const paid = round2(d.payments.reduce((s, p) => s + p.amount, 0));
  const memoNet = round2(
    memosFor(state, d.id).reduce((s, m) => s + (m.kind === "debit" ? m.amount : -m.amount), 0),
  );
  const balance = d.status === "void" ? 0 : round2(d.total + memoNet - paid);
  let key: DocKey = d.status;
  if (d.status === "issued") key = balance <= 0.004 ? "paid" : paid > 0 ? "partial" : "issued";
  const labels: Record<DocKey, string> = {
    draft: "Draft",
    pending_review: "Pending review",
    issued: d.side === "AR" ? "Issued" : "Approved",
    partial: "Partially paid",
    paid: "Paid",
    void: "Void",
  };
  const daysPastDue = diffDays(state.asOf, d.dueDate);
  const overdue = d.status === "issued" && balance > 0.004 && daysPastDue > 0;
  return { key, label: labels[key], overdue, daysPastDue, paid, memoNet, balance };
}

/** Difference between the current source net and the snapshot taken at generation. */
export function sourceDrift(state: DemoState, d: Doc): number {
  if (!d.idemKey || !d.periodStart || !d.periodEnd || d.status === "void") return 0;
  const r = rollup(state, d.side, d.partnerId, d.periodStart, d.periodEnd, d.currency);
  const drift = round2(r.net - d.snapshotNet);
  return Math.abs(drift) < 0.005 ? 0 : drift;
}

export const BUCKETS = ["Current", "0–30", "31–60", "61–90", "90+"] as const;
export type Bucket = (typeof BUCKETS)[number];
export function bucketOf(daysPastDue: number): Bucket {
  if (daysPastDue <= 0) return "Current";
  if (daysPastDue <= 30) return "0–30";
  if (daysPastDue <= 60) return "31–60";
  if (daysPastDue <= 90) return "61–90";
  return "90+";
}
export interface AgingItem {
  doc: Doc;
  view: DocView;
  bucket: Bucket;
  base: number;
}
export function agingItems(state: DemoState, side: Side): AgingItem[] {
  const out: AgingItem[] = [];
  for (const d of state.docs) {
    if (d.side !== side || d.status !== "issued") continue;
    const view = docView(state, d);
    if (view.balance <= 0.004) continue;
    out.push({ doc: d, view, bucket: bucketOf(view.daysPastDue), base: toBase(state, view.balance, d.currency) });
  }
  return out;
}

/* ---------- Journal ---------- */

export function buildJournal(state: DemoState): JournalEntry[] {
  const out: JournalEntry[] = [];
  for (const d of state.docs) {
    if (d.status !== "issued") continue;
    const partner = findPartner(state, d.partnerId)?.name ?? d.partnerId;
    if (d.side === "AR") {
      const lines = [
        { account: "1100", debit: d.total, credit: 0 },
        { account: "4000", debit: 0, credit: round2(d.total - d.tax) },
      ];
      if (d.tax > 0) lines.push({ account: "2100", debit: 0, credit: d.tax });
      out.push({ id: `je-${d.id}`, date: d.issueDate, ref: d.number, memo: `Invoice issued · ${partner}`, docId: d.id, currency: d.currency, source: "invoice", lines });
    } else {
      out.push({
        id: `je-${d.id}`, date: d.issueDate, ref: d.number, memo: `Bill approved · ${partner}`, docId: d.id, currency: d.currency, source: "bill",
        lines: [
          { account: d.ledgerAccount || "5000", debit: d.total, credit: 0 },
          { account: "2000", debit: 0, credit: d.total },
        ],
      });
    }
    for (const p of d.payments) {
      out.push({
        id: `je-${p.id}`, date: p.date, ref: `${d.number} · ${p.reference}`, memo: `Payment recorded (simulated) · ${partner}`, docId: d.id, currency: d.currency, source: "payment",
        lines:
          d.side === "AR"
            ? [{ account: "1000", debit: p.amount, credit: 0 }, { account: "1100", debit: 0, credit: p.amount }]
            : [{ account: "2000", debit: p.amount, credit: 0 }, { account: "1000", debit: 0, credit: p.amount }],
      });
    }
  }
  for (const m of state.memos) {
    const ar = m.side === "AR";
    const control = ar ? "1100" : "2000";
    const pl = ar ? "4000" : "5000";
    // A credit lowers the open balance, a debit raises it.
    const controlDebit = ar ? m.kind === "debit" : m.kind === "credit";
    out.push({
      id: `je-${m.id}`, date: m.date, ref: m.number, memo: `${m.kind === "credit" ? "Credit" : "Debit"} memo · ${m.reason}`, docId: m.docId, currency: m.currency, source: "memo",
      lines: controlDebit
        ? [{ account: control, debit: m.amount, credit: 0 }, { account: pl, debit: 0, credit: m.amount }]
        : [{ account: pl, debit: m.amount, credit: 0 }, { account: control, debit: 0, credit: m.amount }],
    });
  }
  out.push(...state.manualJournal);
  return out.sort((a, b) => (a.date === b.date ? (a.id < b.id ? -1 : 1) : a.date < b.date ? 1 : -1));
}

/* ---------- Reporting ---------- */

export interface Totals {
  revenue: number;
  payout: number;
  profit: number;
}
export function eventTotals(
  state: DemoState,
  from: string,
  to: string,
  filter?: (e: SourceEvent) => boolean,
): Totals {
  let revenue = 0;
  let payout = 0;
  for (const e of eventIndex(state).all) {
    if (e.status !== "approved" || e.date < from || e.date > to) continue;
    if (filter && !filter(e)) continue;
    revenue += e.revenue;
    payout += e.payout;
  }
  return { revenue: round2(revenue), payout: round2(payout), profit: round2(revenue - payout) };
}
export function partnerStats(state: DemoState, p: Partner, days: number): Totals {
  const from = addDays(state.asOf, -(days - 1));
  const buyerCamps = new Set(CAMPAIGNS.filter((c) => c.buyerId === p.id).map((c) => c.id));
  return eventTotals(state, from, state.asOf, (e) =>
    p.kind === "publisher" ? e.publisherId === p.id : buyerCamps.has(e.campaignId),
  );
}
export function networkReport(state: DemoState, from: string, to: string) {
  const ids: NetworkId[] = ["everflow", "callgrid", "leadprosper"];
  return ids.map((n) => ({ network: n, name: NETWORKS[n].name, ...eventTotals(state, from, to, (e) => e.network === n) }));
}

export function outstanding(state: DemoState, partnerId: string) {
  let balance = 0;
  let overdue = 0;
  let currency = "USD";
  for (const d of state.docs) {
    if (d.partnerId !== partnerId || d.status !== "issued") continue;
    const v = docView(state, d);
    balance += v.balance;
    if (v.overdue) overdue += v.balance;
    currency = d.currency;
  }
  return { balance: round2(balance), overdue: round2(overdue), currency };
}

export interface CashWeek {
  label: string;
  start: string | null;
  end: string | null;
  arDue: number;
  arProjected: number;
  apDue: number;
  apProjected: number;
}
/** Expected cash by due date, in base currency: open documents plus not-yet-generated periods. */
export function cashflow(state: DemoState, weeks = 6): CashWeek[] {
  const monday = basePeriod("weekly", state.asOf, state.settings.biweeklyAnchor).start;
  const out: CashWeek[] = [
    { label: "Overdue", start: null, end: addDays(state.asOf, -1), arDue: 0, arProjected: 0, apDue: 0, apProjected: 0 },
  ];
  for (let i = 0; i < weeks; i++) {
    const start = i === 0 ? state.asOf : addDays(monday, i * 7);
    out.push({ label: "", start, end: addDays(monday, i * 7 + 6), arDue: 0, arProjected: 0, apDue: 0, apProjected: 0 });
  }
  const slot = (due: string) =>
    due < state.asOf ? out[0] : out.find((w) => w.start !== null && w.end !== null && due >= w.start && due <= w.end);
  for (const d of state.docs) {
    if (d.status === "void") continue;
    const v = docView(state, d);
    const amount = d.status === "issued" ? v.balance : d.total;
    if (amount <= 0.004) continue;
    const w = slot(d.dueDate);
    if (!w) continue;
    const base = toBase(state, amount, d.currency);
    if (d.status === "issued") {
      if (d.side === "AR") w.arDue += base;
      else w.apDue += base;
    } else if (d.side === "AR") w.arProjected += base;
    else w.apProjected += base;
  }
  for (const r of previewRows(state)) {
    if ((r.status !== "ready" && r.status !== "open") || !r.due) continue;
    const w = slot(r.due);
    if (!w) continue;
    const base = toBase(state, r.total, r.currency);
    if (r.side === "AR") w.arProjected += base;
    else w.apProjected += base;
  }
  return out;
}

export type { Publisher, Buyer };

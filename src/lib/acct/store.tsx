import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { DEMO_USER, campaignById } from "./data";
import { round2 } from "./dates";
import { docView, findPartner, previewRows, rollup, sourceDrift, termsLabel } from "./engine";
import { createSeed, docFromRow } from "./seed";
import type {
  AuditEntry,
  Buyer,
  DemoState,
  Doc,
  DocLine,
  JournalLine,
  ListRow,
  NetworkId,
  Publisher,
  Role,
  Settings,
  Side,
  Terms,
} from "./types";

const STORAGE_KEY = "wovo-accounting-demo-v1";

function clock(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export interface ManualDocInput {
  side: Side;
  partnerId: string;
  entityId: string;
  campaign: string;
  currency: string;
  issueDate: string;
  dueDate: string;
  termsLabel: string;
  ledgerAccount: string;
  lines: DocLine[];
  taxRate: number;
  discount: number;
  paymentMethod: string;
  notes: string;
}

function makeActions(commit: (fn: (s: DemoState) => DemoState) => DemoState, get: () => DemoState) {
  const stamp = (s: DemoState) => `${s.asOf} ${clock()}`;
  const log = (s: DemoState, text: string): AuditEntry[] => [{ at: stamp(s), by: DEMO_USER, text }, ...s.activity].slice(0, 60);
  const patchDoc = (s: DemoState, id: string, fn: (d: Doc) => Doc): Doc[] => s.docs.map((d) => (d.id === id ? fn(d) : d));
  const audit = (s: DemoState, d: Doc, text: string): Doc => ({ ...d, audit: [...d.audit, { at: stamp(s), by: DEMO_USER, text }] });

  return {
    setAsOf: (asOf: string) => commit((s) => ({ ...s, asOf })),
    setRole: (role: Role) => commit((s) => ({ ...s, role })),
    reset: () => commit(() => createSeed()),

    updatePublisher: (id: string, patch: Partial<Publisher>, text: string) =>
      commit((s) => ({
        ...s,
        publishers: s.publishers.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        activity: log(s, `${text} · ${findPartner(s, id)?.name ?? id}`),
      })),
    updateBuyer: (id: string, patch: Partial<Buyer>, text: string) =>
      commit((s) => ({
        ...s,
        buyers: s.buyers.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        activity: log(s, `${text} · ${findPartner(s, id)?.name ?? id}`),
      })),

    /** New terms apply from their effective date. Existing documents are never touched. */
    saveTerms: (id: string, terms: Terms, extra: Partial<Publisher> & Partial<Buyer>, summary: string) =>
      commit((s) => {
        const apply = <T extends Publisher | Buyer>(p: T): T => {
          if (p.id !== id) return p;
          let history = p.termsHistory.filter((h) => h.effectiveDate < terms.effectiveDate);
          if (p.terms && p.terms.effectiveDate < terms.effectiveDate) history = [...history, p.terms];
          return {
            ...p,
            ...extra,
            terms,
            termsHistory: history,
            termsAudit: [...p.termsAudit, { at: stamp(s), by: DEMO_USER, text: summary }],
          };
        };
        return {
          ...s,
          publishers: s.publishers.map(apply),
          buyers: s.buyers.map(apply),
          activity: log(s, `Payment terms updated · ${findPartner(s, id)?.name ?? id}: ${termsLabel(terms)}`),
        };
      }),

    addNote: (id: string, text: string) =>
      commit((s) => {
        const add = <T extends Publisher | Buyer>(p: T): T =>
          p.id === id ? { ...p, notes: [{ at: stamp(s), by: DEMO_USER, text }, ...p.notes] } : p;
        return { ...s, publishers: s.publishers.map(add), buyers: s.buyers.map(add) };
      }),

    resolveMapping: (id: string, network: NetworkId) =>
      commit((s) => ({
        ...s,
        publishers: s.publishers.map((p) =>
          p.id === id
            ? { ...p, networks: p.networks.map((n) => (n.network === network ? { ...n, mapped: true, externalId: "CG-SRC-9917" } : n)) }
            : p,
        ),
        activity: log(s, `Network mapping resolved · ${findPartner(s, id)?.name ?? id}`),
      })),

    syncNow: () =>
      commit((s) => ({
        ...s,
        sync: {
          everflow: { stale: false, lastSync: s.asOf },
          callgrid: { stale: false, lastSync: s.asOf },
          leadprosper: { stale: false, lastSync: s.asOf },
        },
        activity: log(s, "Simulated network sync completed for Everflow, CallGrid and LeadProsper"),
      })),

    /** One draft per closed period. A second request for the same key creates nothing. */
    generateDrafts: (keys: string[]) => {
      const created: string[] = [];
      const existing: string[] = [];
      commit((s) => {
        const rows = previewRows(s);
        const seq = { ...s.seq };
        const docs = [...s.docs];
        for (const key of keys) {
          const row = rows.find((r) => r.key === key);
          if (!row) continue;
          const dupe = docs.find((d) => d.idemKey === key && d.status !== "void");
          if (dupe) {
            existing.push(dupe.number);
            continue;
          }
          if (row.status !== "ready") continue;
          const number = row.side === "AR" ? `INV-${seq.inv++}` : `BILL-${String(seq.bill++).padStart(4, "0")}`;
          docs.unshift(docFromRow(row, `doc${seq.id++}`, number, stamp(s), DEMO_USER));
          created.push(number);
        }
        if (!created.length) return s;
        return { ...s, docs, seq, activity: log(s, `Drafts generated: ${created.join(", ")}`) };
      });
      return { created, existing };
    },

    submitForReview: (id: string) =>
      commit((s) => ({
        ...s,
        docs: patchDoc(s, id, (d) => audit(s, { ...d, status: "pending_review" }, "Submitted for review")),
        activity: log(s, `Submitted for review · ${s.docs.find((d) => d.id === id)?.number ?? ""}`),
      })),
    approve: (id: string) =>
      commit((s) => ({
        ...s,
        docs: patchDoc(s, id, (d) =>
          audit(s, { ...d, status: "issued" }, d.side === "AR" ? "Reviewed and issued (not sent – demo)" : "Reviewed and approved (no transfer – demo)"),
        ),
        activity: log(s, `Approved · ${s.docs.find((d) => d.id === id)?.number ?? ""}`),
      })),
    voidDoc: (id: string, reason: string) =>
      commit((s) => ({
        ...s,
        docs: patchDoc(s, id, (d) => audit(s, { ...d, status: "void", voidReason: reason }, `Voided after review: ${reason}`)),
        activity: log(s, `Voided · ${s.docs.find((d) => d.id === id)?.number ?? ""}`),
      })),
    recordPayment: (id: string, p: { amount: number; date: string; method: string; reference: string }) =>
      commit((s) => {
        const seq = { ...s.seq };
        const payId = `pay${seq.id++}`;
        return {
          ...s,
          seq,
          docs: patchDoc(s, id, (d) =>
            audit(
              s,
              { ...d, payments: [...d.payments, { id: payId, ...p, amount: round2(p.amount) }] },
              `Payment recorded (simulated, no transfer): ${p.amount.toFixed(2)} ${d.currency} via ${p.method}`,
            ),
          ),
          activity: log(s, `Payment recorded (simulated) · ${s.docs.find((d) => d.id === id)?.number ?? ""}`),
        };
      }),
    logFollowUp: (id: string, text: string) =>
      commit((s) => ({ ...s, docs: patchDoc(s, id, (d) => audit(s, d, text)), activity: log(s, `${text} · ${s.docs.find((d) => d.id === id)?.number ?? ""}`) })),

    createManualDoc: (input: ManualDocInput) => {
      let id = "";
      commit((s) => {
        const seq = { ...s.seq };
        id = `doc${seq.id++}`;
        const number = input.side === "AR" ? `INV-${seq.inv++}` : `BILL-${String(seq.bill++).padStart(4, "0")}`;
        const sub = round2(input.lines.reduce((t, l) => t + l.amount, 0));
        const taxable = round2(sub - input.discount);
        const tax = round2((taxable * input.taxRate) / 100);
        const doc: Doc = {
          id, side: input.side, number, partnerId: input.partnerId, entityId: input.entityId, currency: input.currency,
          periodStart: null, periodEnd: null, idemKey: null, issueDate: input.issueDate, dueDate: input.dueDate,
          termsLabel: input.termsLabel, lines: input.lines, sourceAmount: sub, adjustments: 0, discount: input.discount,
          taxRate: input.taxRate, tax, total: round2(taxable + tax), heldAmount: 0, eventCount: 0, duplicatesRemoved: 0,
          status: "draft", payments: [], audit: [{ at: stamp(s), by: DEMO_USER, text: "Manual draft created" }],
          snapshotNet: sub, snapshotAt: stamp(s), manual: true, notes: input.notes, voidReason: null,
          campaign: input.campaign || null, ledgerAccount: input.ledgerAccount, paymentMethod: input.paymentMethod,
        };
        return { ...s, seq, docs: [doc, ...s.docs], activity: log(s, `Manual draft created · ${number}`) };
      });
      return id;
    },

    createMemo: (input: { docId: string; kind: "credit" | "debit"; amount: number; reason: string }) =>
      commit((s) => {
        const d = s.docs.find((x) => x.id === input.docId);
        if (!d) return s;
        const seq = { ...s.seq };
        const number = `CM-${String(seq.memo++).padStart(4, "0")}`;
        return {
          ...s,
          seq,
          memos: [
            { id: `memo${seq.id++}`, number, side: d.side, kind: input.kind, docId: d.id, partnerId: d.partnerId, currency: d.currency, amount: round2(input.amount), reason: input.reason, date: s.asOf, by: DEMO_USER },
            ...s.memos,
          ],
          docs: patchDoc(s, d.id, (x) => audit(s, x, `${input.kind === "credit" ? "Credit" : "Debit"} memo ${number} linked: ${input.amount.toFixed(2)} ${d.currency}`)),
          activity: log(s, `${input.kind === "credit" ? "Credit" : "Debit"} memo ${number} linked to ${d.number}`),
        };
      }),

    /** Resolve an adjustment review. Drafts are refreshed; issued documents keep their snapshot and get a memo. */
    resolveDrift: (id: string) =>
      commit((s) => {
        const d = s.docs.find((x) => x.id === id);
        if (!d || !d.periodStart || !d.periodEnd) return s;
        const drift = sourceDrift(s, d);
        if (!drift) return s;
        const r = rollup(s, d.side, d.partnerId, d.periodStart, d.periodEnd, d.currency);
        if (d.status === "draft" || d.status === "pending_review") {
          const tax = round2((r.net * d.taxRate) / 100);
          return {
            ...s,
            docs: patchDoc(s, id, (x) =>
              audit(s, { ...x, lines: r.lines, sourceAmount: r.gross, adjustments: -r.reversed, heldAmount: r.held, tax, total: round2(r.net + tax), snapshotNet: r.net, snapshotAt: stamp(s), eventCount: r.eventCount }, `Draft refreshed from source (change ${drift.toFixed(2)})`),
            ),
            activity: log(s, `Draft refreshed from source · ${d.number}`),
          };
        }
        const seq = { ...s.seq };
        const number = `CM-${String(seq.memo++).padStart(4, "0")}`;
        const gross = round2(Math.abs(drift) * (1 + d.taxRate / 100));
        return {
          ...s,
          seq,
          memos: [
            { id: `memo${seq.id++}`, number, side: d.side, kind: drift < 0 ? "credit" : "debit", docId: d.id, partnerId: d.partnerId, currency: d.currency, amount: gross, reason: "Source data changed after issue (adjustment review)", date: s.asOf, by: DEMO_USER },
            ...s.memos,
          ],
          docs: patchDoc(s, id, (x) => audit(s, { ...x, snapshotNet: r.net }, `Adjustment review resolved with memo ${number}; issued document unchanged`)),
          activity: log(s, `Adjustment memo ${number} created for ${d.number}`),
        };
      }),

    /** Adds a late fraud reversal to the most recent generated period so the adjustment review can be shown. */
    simulateLateData: () => {
      let target = "";
      commit((s) => {
        const d = s.docs.find((x) => x.idemKey && x.status !== "void" && x.periodStart && x.lines.some((l) => l.network));
        if (!d || !d.periodStart) return s;
        const line = d.lines.find((l) => l.network);
        const partner = findPartner(s, d.partnerId);
        if (!line?.network || !partner) return s;
        const camp = [...Array(10).keys()].map((i) => campaignById(`c${i + 1}`)).find((c) => c?.name === line.campaign);
        if (!camp) return s;
        const publisherId = d.side === "AP" ? d.partnerId : (s.publishers[0]?.id ?? "p1");
        target = d.number;
        return {
          ...s,
          lateEvents: [
            ...s.lateEvents,
            { id: `LATE-${s.seq.id}`, date: d.periodStart, network: line.network, campaignId: camp.id, publisherId, revenue: -420, payout: -285, status: "approved", late: true },
          ],
          seq: { ...s.seq, id: s.seq.id + 1 },
          activity: log(s, `Late source change imported for ${d.number} (simulated fraud reversal)`),
        };
      });
      return target;
    },

    matchBank: (txnId: string, docId: string, paymentId: string) =>
      commit((s) => ({ ...s, bank: s.bank.map((b) => (b.id === txnId ? { ...b, match: { docId, paymentId }, category: null } : b)), activity: log(s, "Bank line matched to a recorded payment") })),
    unmatchBank: (txnId: string) =>
      commit((s) => ({ ...s, bank: s.bank.map((b) => (b.id === txnId ? { ...b, match: null, category: null } : b)), activity: log(s, "Bank line unmatched") })),
    categorizeBank: (txnId: string, category: string) =>
      commit((s) => ({ ...s, bank: s.bank.map((b) => (b.id === txnId ? { ...b, category } : b)), activity: log(s, `Bank line categorized as ${category}`) })),
    simulateBankFeed: () => {
      let added = 0;
      commit((s) => {
        const known = new Set(s.bank.map((b) => `${b.date}|${b.amount}`));
        const linked = new Set(s.bank.flatMap((b) => (b.match ? [b.match.paymentId] : [])));
        const seq = { ...s.seq };
        const bank = [...s.bank];
        for (const d of s.docs) {
          for (const p of d.payments) {
            const amount = d.side === "AR" ? p.amount : -p.amount;
            if (linked.has(p.id) || known.has(`${p.date}|${amount}`)) continue;
            bank.unshift({ id: `bank${seq.id++}`, date: p.date, description: `${d.side === "AR" ? "ACH CREDIT" : "ACH DEBIT"} ${(findPartner(s, d.partnerId)?.legalName ?? "").toUpperCase()}`, amount, currency: d.currency, accountId: d.currency === "EUR" ? "EUR collections" : "Operating account", match: null, category: null });
            added++;
          }
        }
        if (!added) return s;
        return { ...s, seq, bank, activity: log(s, `Simulated bank feed imported ${added} line(s)`) };
      });
      return added;
    },

    postManualJournal: (input: { date: string; memo: string; lines: JournalLine[] }) =>
      commit((s) => {
        const seq = { ...s.seq };
        const n = seq.je++;
        return {
          ...s,
          seq,
          manualJournal: [...s.manualJournal, { id: `mje${n}`, date: input.date, ref: `JE-${String(n).padStart(4, "0")}`, memo: input.memo, docId: null, currency: "USD", source: "manual", lines: input.lines }],
          activity: log(s, `Manual journal entry JE-${String(n).padStart(4, "0")} posted to the demo ledger`),
        };
      }),

    updateSettings: (patch: Partial<Settings>, text: string) =>
      commit((s) => ({ ...s, settings: { ...s.settings, ...patch }, activity: log(s, text) })),
    setList: (key: string, rows: ListRow[]) =>
      commit((s) => ({ ...s, settings: { ...s.settings, lists: { ...s.settings.lists, [key]: rows } } })),

    balanceOf: (id: string) => {
      const s = get();
      const d = s.docs.find((x) => x.id === id);
      return d ? docView(s, d).balance : 0;
    },
  };
}

type Actions = ReturnType<typeof makeActions>;
interface Ctx {
  state: DemoState;
  actions: Actions;
  can: { edit: boolean; settings: boolean; reason: string };
}
const DemoContext = createContext<Ctx | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(() => createSeed());
  const ref = useRef(state);
  const loaded = useRef(false);

  // Saved demo state is read after the first render so the server and browser render the same page.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoState;
        if (parsed && parsed.version === 1 && Array.isArray(parsed.docs)) {
          ref.current = parsed;
          setState(parsed);
        }
      }
    } catch {
      // Unreadable saved state: keep the seed.
    }
    loaded.current = true;
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage unavailable: the demo still works for this visit.
    }
  }, [state]);

  const actions = useMemo(
    () =>
      makeActions(
        (fn) => {
          const next = fn(ref.current);
          ref.current = next;
          setState(next);
          return next;
        },
        () => ref.current,
      ),
    [],
  );

  const can = useMemo(
    () => ({
      edit: state.role !== "manager",
      settings: state.role === "admin",
      reason:
        state.role === "manager"
          ? "Manager role is read-only in this prototype"
          : "Only the Admin role can change accounting settings in this prototype",
    }),
    [state.role],
  );

  return <DemoContext.Provider value={{ state, actions, can }}>{children}</DemoContext.Provider>;
}

export function useDemo(): Ctx {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo must be used inside DemoProvider");
  return ctx;
}

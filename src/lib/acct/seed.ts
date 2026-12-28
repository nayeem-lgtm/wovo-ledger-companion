import { DEFAULT_AS_OF, seedBuyers, seedPublishers, seedSettings } from "./data";
import { addDays, minDate, round2 } from "./dates";
import { findPartner, previewRows, taxRateFor, termsLabel } from "./engine";
import type { BankTxn, DemoState, Doc, DocStatus, Payment, PreviewRow, Side } from "./types";

export function docFromRow(row: PreviewRow, id: string, number: string, at: string, by: string): Doc {
  return {
    id, side: row.side, number, partnerId: row.partnerId, entityId: row.entityId, currency: row.currency,
    periodStart: row.start, periodEnd: row.end, idemKey: row.key, issueDate: row.issue ?? at.slice(0, 10),
    dueDate: row.due ?? at.slice(0, 10), termsLabel: row.termsLabel, lines: row.lines, sourceAmount: row.gross,
    adjustments: row.adjustments, discount: 0, taxRate: row.taxRate, tax: row.tax, total: row.total,
    heldAmount: row.held, eventCount: row.eventCount, duplicatesRemoved: row.duplicates, status: "draft",
    payments: [], audit: [{ at, by, text: `Draft generated from billing preview (key ${row.key})` }],
    snapshotNet: row.net, snapshotAt: at, manual: false, notes: "", voidReason: null, campaign: null,
    ledgerAccount: row.side === "AP" ? "5000" : "4000", paymentMethod: "",
  };
}

const PLAN: Record<string, { status: DocStatus; paid: number }> = {
  "p2:2026-11-30": { status: "issued", paid: 1 },
  "p2:2026-12-07": { status: "issued", paid: 1 },
  "p2:2026-12-14": { status: "issued", paid: 1 },
  "b2:2026-11-30": { status: "issued", paid: 1 },
  "b2:2026-12-07": { status: "issued", paid: 1 },
  "b2:2026-12-14": { status: "issued", paid: 0.5 },
  "p7:2026-11-30": { status: "issued", paid: 1 },
  "p7:2026-12-07": { status: "issued", paid: 1 },
  "p7:2026-12-21": { status: "pending_review", paid: 0 },
  "p4:2026-11-30": { status: "issued", paid: 0.6 },
  "p4:2026-12-14": { status: "pending_review", paid: 0 },
  "b7:2026-11-30": { status: "issued", paid: 0.4 },
  "p3:2026-12-01": { status: "issued", paid: 1 },
  "b3:2026-12-01": { status: "issued", paid: 0.5 },
};

interface Legacy {
  side: Side; number: string; partnerId: string; start: string; end: string; issue: string; due: string;
  net: number; paid: number; payDate: string; label: string;
}
const LEGACY: Legacy[] = [
  { side: "AR", number: "INV-0988", partnerId: "b3", start: "2026-09-01", end: "2026-09-15", issue: "2026-09-16", due: "2026-10-01", net: 31150, paid: 27000, payDate: "2026-10-09", label: "Twice monthly · Net 15" },
  { side: "AR", number: "INV-1012", partnerId: "b7", start: "2026-10-19", end: "2026-11-01", issue: "2026-11-02", due: "2026-11-16", net: 18400, paid: 6000, payDate: "2026-12-02", label: "Bi-weekly · Net 14" },
  { side: "AR", number: "INV-1019", partnerId: "b2", start: "2026-10-12", end: "2026-10-18", issue: "2026-10-19", due: "2026-10-26", net: 9820, paid: 2500, payDate: "2026-11-05", label: "Weekly · Net 7" },
  { side: "AR", number: "INV-1030", partnerId: "b3", start: "2026-11-16", end: "2026-11-30", issue: "2026-12-01", due: "2026-12-16", net: 14900, paid: 14900, payDate: "2026-12-15", label: "Twice monthly · Net 15" },
  { side: "AR", number: "INV-1031", partnerId: "b1", start: "2026-11-01", end: "2026-11-30", issue: "2026-12-01", due: "2026-12-31", net: 118250, paid: 60000, payDate: "2026-12-29", label: "Monthly · Net 30" },
  { side: "AR", number: "INV-1032", partnerId: "b6", start: "2026-11-01", end: "2026-11-30", issue: "2026-12-01", due: "2026-12-30", net: 21400, paid: 0, payDate: "", label: "Monthly · Net 30" },
  { side: "AP", number: "BILL-0351", partnerId: "p3", start: "2026-09-01", end: "2026-09-15", issue: "2026-09-16", due: "2026-10-01", net: 20450, paid: 19200, payDate: "2026-10-02", label: "Twice monthly · Net 15" },
  { side: "AP", number: "BILL-0377", partnerId: "p6", start: "2026-08-01", end: "2026-08-31", issue: "2026-09-01", due: "2026-10-16", net: 9800, paid: 0, payDate: "", label: "Monthly · Net 45" },
  { side: "AP", number: "BILL-0398", partnerId: "p4", start: "2026-10-19", end: "2026-11-01", issue: "2026-11-02", due: "2026-11-16", net: 13600, paid: 8000, payDate: "2026-11-17", label: "Bi-weekly · Net 14" },
  { side: "AP", number: "BILL-0410", partnerId: "p2", start: "2026-11-23", end: "2026-11-29", issue: "2026-11-30", due: "2026-12-07", net: 6940, paid: 6940, payDate: "2026-12-07", label: "Weekly · Net 7" },
  { side: "AP", number: "BILL-0412", partnerId: "p1", start: "2026-11-01", end: "2026-11-30", issue: "2026-12-01", due: "2026-12-31", net: 72900, paid: 40000, payDate: "2026-12-30", label: "Monthly · Net 30" },
];

export function createSeed(): DemoState {
  const state: DemoState = {
    version: 1,
    asOf: "2026-12-28",
    role: "finance",
    publishers: seedPublishers(),
    buyers: seedBuyers(),
    docs: [],
    memos: [],
    bank: [],
    manualJournal: [],
    lateEvents: [],
    sync: {
      everflow: { stale: false, lastSync: "2026-12-28" },
      callgrid: { stale: false, lastSync: "2026-12-28" },
      leadprosper: { stale: false, lastSync: "2026-12-28" },
    },
    seq: { inv: 1041, bill: 421, memo: 12, je: 31, id: 1 },
    settings: seedSettings(),
    activity: [],
  };
  const nextId = (p: string) => `${p}${state.seq.id++}`;
  const docs: Doc[] = [];
  const pay = (d: Doc, amount: number, date: string): Payment => ({
    id: nextId("pay"),
    date,
    amount: round2(amount),
    method: d.side === "AR" ? "ACH (simulated)" : "ACH (simulated)",
    reference: `SIM-${d.number.replace(/\D/g, "")}-${d.payments.length + 1}`,
  });

  for (const l of LEGACY) {
    const partner = findPartner(state, l.partnerId);
    const cur = partner?.terms?.currency ?? "USD";
    const taxRate = l.side === "AR" && partner ? taxRateFor(state, partner.taxCode) : 0;
    const tax = round2((l.net * taxRate) / 100);
    const d: Doc = {
      id: nextId("doc"), side: l.side, number: l.number, partnerId: l.partnerId, entityId: partner?.entityId ?? "us",
      currency: cur, periodStart: l.start, periodEnd: l.end, idemKey: null, issueDate: l.issue, dueDate: l.due,
      termsLabel: l.label,
      lines: [{ description: "Network activity for the period (imported before the demo window)", network: null, campaign: null, trafficType: null, qty: 1, rate: l.net, amount: l.net }],
      sourceAmount: l.net, adjustments: 0, discount: 0, taxRate, tax, total: round2(l.net + tax), heldAmount: 0,
      eventCount: 0, duplicatesRemoved: 0, status: "issued", payments: [],
      audit: [
        { at: `${l.issue} 08:00`, by: "Billing automation", text: "Draft generated for closed period" },
        { at: `${l.issue} 10:30`, by: "Alex Morgan", text: l.side === "AR" ? "Reviewed and issued" : "Reviewed and approved" },
      ],
      snapshotNet: l.net, snapshotAt: `${l.issue} 08:00`, manual: false, notes: "", voidReason: null, campaign: null,
      ledgerAccount: l.side === "AP" ? "5000" : "4000", paymentMethod: "",
    };
    if (l.paid > 0) {
      d.payments.push(pay(d, l.paid, l.payDate));
      d.audit.push({ at: `${l.payDate} 11:00`, by: "Alex Morgan", text: `Payment recorded (simulated): ${l.paid.toFixed(2)} ${cur}` });
    }
    docs.push(d);
  }

  // Periods that had closed by Dec 28 were generated by the same engine the preview uses.
  const ready = previewRows(state)
    .filter((r) => r.status === "ready")
    .sort((a, b) => ((a.issue ?? "") < (b.issue ?? "") ? -1 : (a.issue ?? "") > (b.issue ?? "") ? 1 : 0));
  for (const row of ready) {
    const number = row.side === "AR" ? `INV-${state.seq.inv++}` : `BILL-${String(state.seq.bill++).padStart(4, "0")}`;
    const issue = row.issue ?? state.asOf;
    const d = docFromRow(row, nextId("doc"), number, `${issue} 08:00`, "Billing automation");
    const plan = PLAN[`${row.partnerId}:${row.start}`] ?? { status: "issued" as DocStatus, paid: 0 };
    d.status = plan.status;
    d.audit.push({ at: `${issue} 09:15`, by: "Alex Morgan", text: "Submitted for review" });
    if (plan.status === "issued") {
      d.audit.push({ at: `${issue} 10:30`, by: "Alex Morgan", text: row.side === "AR" ? "Reviewed and issued" : "Reviewed and approved" });
      if (plan.paid > 0) {
        const date = minDate(addDays(d.dueDate, -1), "2027-01-04");
        const amount = plan.paid >= 1 ? d.total : Math.round(d.total * plan.paid);
        d.payments.push(pay(d, amount, date));
        d.audit.push({ at: `${date} 11:00`, by: "Alex Morgan", text: `Payment recorded (simulated): ${amount.toFixed(2)} ${d.currency}` });
      }
    }
    docs.push(d);
  }
  state.docs = docs;

  // Simulated bank feed. Three payments are left unmatched for the reconciliation demo.
  const unmatched = new Set(["INV-1031", "BILL-0412", "INV-1019"]);
  const bank: BankTxn[] = [];
  for (const d of docs) {
    const partner = findPartner(state, d.partnerId);
    for (const p of d.payments) {
      bank.push({
        id: nextId("bank"), date: p.date,
        description: `${d.side === "AR" ? "ACH CREDIT" : "ACH DEBIT"} ${(partner?.legalName ?? "").toUpperCase()}`,
        amount: d.side === "AR" ? p.amount : -p.amount, currency: d.currency,
        accountId: d.currency === "EUR" ? "EUR collections" : "Operating account",
        match: unmatched.has(d.number) ? null : { docId: d.id, paymentId: p.id }, category: null,
      });
    }
  }
  bank.push(
    { id: nextId("bank"), date: "2027-01-02", description: "MONTHLY SERVICE FEE", amount: -35, currency: "USD", accountId: "Operating account", match: null, category: null },
    { id: nextId("bank"), date: "2027-01-04", description: "DEPOSIT REF 7741 UNKNOWN SENDER", amount: 1250, currency: "USD", accountId: "Operating account", match: null, category: null },
  );
  state.bank = bank.sort((a, b) => (a.date < b.date ? 1 : -1));

  state.memos = [
    { id: nextId("memo"), number: "CM-0011", side: "AR", kind: "credit", docId: docs.find((d) => d.number === "INV-1012")?.id ?? "", partnerId: "b7", currency: "USD", amount: 900, reason: "Duplicate call credit agreed with buyer", date: "2026-12-10", by: "Alex Morgan" },
  ].filter((m) => m.docId !== "") as DemoState["memos"];

  state.activity = [
    { at: "2027-01-04 16:20", by: "Sara Lindqvist", text: "Note added on HomeShield Warranty: payment terms still to be agreed" },
    { at: "2027-01-04 08:00", by: "Network sync", text: "LeadProsper sync did not complete – last good import Jan 3" },
    { at: "2026-12-30 11:00", by: "Alex Morgan", text: "Payment recorded (simulated) on BILL-0412 · Northbeam Media" },
    { at: "2026-12-29 11:00", by: "Alex Morgan", text: "Payment recorded (simulated) on INV-1031 · Solara Home Energy" },
    { at: "2026-12-28 08:00", by: "Billing automation", text: "Drafts generated for periods closed on Dec 28" },
    { at: "2026-12-11 11:20", by: "Alex Morgan", text: "Compliance hold enabled on Summit Traffic Co" },
  ];
  state.asOf = DEFAULT_AS_OF;
  state.sync = {
    everflow: { stale: false, lastSync: DEFAULT_AS_OF },
    callgrid: { stale: false, lastSync: DEFAULT_AS_OF },
    leadprosper: { stale: true, lastSync: "2027-01-03" },
  };
  // A fresh object: the engine caches derived data per state object.
  return { ...state };
}

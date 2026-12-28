// Profit & Loss model. Reporting hierarchy follows the Ray Advertising P&L template;
// every amount, employee and vendor here is fictional. USD, accrual basis:
// revenue and publisher cost are recognised by service date from the demo network ledger
// (approved events only), not by cash received or paid.
import { CAMPAIGNS } from "./data";
import { endOfMonth, minDate, parts, round2, ymd } from "./dates";
import { eventIndex } from "./engine";
import type { DemoState, NetworkId, Side } from "./types";

export type PnlTab = "revenue" | "cos" | "salaries" | "subs";

export interface PnlDetail {
  id: string;
  date: string;
  name: string;
  ref: string;
  amount: number;
  docs: { id: string; side: Side; number: string }[];
}
export interface PnlLine {
  key: string;
  label: string;
  amount: number;
  tab: PnlTab | null;
  mapping: string;
  rows: PnlDetail[];
}
export interface PartnerAmount {
  partnerId: string;
  name: string;
  amount: number;
  docs: PnlDetail["docs"];
}
export interface PayrollRow {
  id: string;
  name: string;
  role: string;
  country: "USA" | "BD";
  salary: number;
  commission: number;
  bonus: number;
  gross: number;
}
export interface Pnl {
  month: string;
  from: string;
  to: string;
  partial: boolean;
  empty: boolean;
  revenue: PnlLine[];
  totalRevenue: number;
  cogs: PnlLine[];
  totalCogs: number;
  grossProfit: number;
  grossMargin: number | null;
  opex: PnlLine[];
  totalOpex: number;
  netBeforeTax: number;
  taxRate: number;
  incomeTax: number;
  netProfit: number;
  revenueGroups: { ringba: PartnerAmount[]; everflow: PartnerAmount[] };
  cosGroups: { everflow: PartnerAmount[]; ringba: PartnerAmount[] };
  payroll: { posted: boolean; period: string; rows: PayrollRow[] };
  preparedBy: string;
  datePrepared: string;
}

/** Explicit network mapping: CallGrid demo activity reports under "Ringba & CallGrid". */
const GROUP: Record<NetworkId, "ringba" | "everflow"> = { callgrid: "ringba", everflow: "everflow", leadprosper: "everflow" };

export const TAX_RATE = 21;
export const PREPARED_BY = "Morgan Hale · Finance Reviewer (fictional)";

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}
/** Deterministic whole-dollar amount that varies a little from month to month. */
function vary(month: string, seed: string, base: number, spread = 0.08): number {
  return Math.round(base * (1 + (hash(month + seed) - 0.5) * 2 * spread));
}

const EMPLOYEES: { id: string; name: string; role: string; country: "USA" | "BD"; salary: number; commission: number; bonus: number }[] = [
  { id: "E-101", name: "Avery Lindholm", role: "Operations Lead", country: "USA", salary: 8400, commission: 0, bonus: 600 },
  { id: "E-102", name: "Casey Brandt", role: "Senior Account Manager", country: "USA", salary: 7200, commission: 950, bonus: 450 },
  { id: "E-103", name: "Riley Okonjo", role: "Affiliate Manager", country: "USA", salary: 6400, commission: 720, bonus: 300 },
  { id: "E-104", name: "Devon Marsh", role: "Finance Analyst", country: "USA", salary: 6900, commission: 0, bonus: 250 },
  { id: "E-105", name: "Quinn Albrecht", role: "Compliance Specialist", country: "USA", salary: 6100, commission: 0, bonus: 0 },
  { id: "E-201", name: "Tanvir Hossain", role: "Support Team Lead", country: "BD", salary: 1350, commission: 0, bonus: 180 },
  { id: "E-202", name: "Nusrat Jahan", role: "Publisher Support", country: "BD", salary: 900, commission: 60, bonus: 90 },
  { id: "E-203", name: "Rafiq Chowdhury", role: "Data Operations", country: "BD", salary: 980, commission: 0, bonus: 110 },
  { id: "E-204", name: "Sharmin Akter", role: "QA Reviewer", country: "BD", salary: 820, commission: 0, bonus: 70 },
  { id: "E-205", name: "Imran Kabir", role: "Reporting Analyst", country: "BD", salary: 1050, commission: 0, bonus: 120 },
  { id: "E-206", name: "Farzana Rahman", role: "Accounts Assistant", country: "BD", salary: 870, commission: 0, bonus: 0 },
];

/** Mock expense register. One P&L line per category; the mapping is one to one. */
const EXPENSES: { key: string; day: number; name: string; base: number }[] = [
  { key: "rent", day: 1, name: "Office rent – USA suite (demo)", base: 3200 },
  { key: "rent", day: 1, name: "Office rent – BD floor (demo)", base: 950 },
  { key: "platform", day: 3, name: "Call tracking platform (demo)", base: 1450 },
  { key: "platform", day: 3, name: "Affiliate tracking platform (demo)", base: 1900 },
  { key: "platform", day: 5, name: "Lead distribution platform (demo)", base: 780 },
  { key: "platform", day: 8, name: "CRM seats (demo)", base: 420 },
  { key: "platform", day: 12, name: "Cloud hosting (demo)", base: 610 },
  { key: "platform", day: 12, name: "Team chat and email (demo)", base: 240 },
  { key: "utilities", day: 15, name: "Utilities – USA (demo)", base: 310 },
  { key: "utilities", day: 15, name: "Utilities – BD (demo)", base: 180 },
  { key: "office", day: 10, name: "Office supplies – USA (demo)", base: 260 },
  { key: "office", day: 18, name: "Office supplies – BD (demo)", base: 140 },
  { key: "statutory", day: 20, name: "Late filing interest (demo)", base: 85 },
  { key: "promotion", day: 9, name: "Industry conference sponsorship (demo)", base: 1500 },
  { key: "promotion", day: 22, name: "Partner dinner (demo)", base: 380 },
  { key: "licenses", day: 6, name: "State business licence renewal (demo)", base: 225 },
  { key: "licenses", day: 14, name: "Telemarketing registration (demo)", base: 150 },
  { key: "trip", day: 17, name: "Team travel package (demo)", base: 1150 },
  { key: "insurance", day: 2, name: "General liability policy (demo)", base: 410 },
  { key: "insurance", day: 2, name: "Errors and omissions policy (demo)", base: 365 },
  { key: "bank", day: 28, name: "Wire and account fees (demo)", base: 95 },
];

const OPEX_LINES: { key: string; label: string; tab: PnlTab | null; mapping: string }[] = [
  { key: "sal_usa", label: "Salaries & Wages Expense – Indirect – USA", tab: "salaries", mapping: "Payroll register, USA: calculated salary + commission. Performance bonus is excluded here." },
  { key: "sal_bd", label: "Salaries & Wages Expense – Indirect – BD", tab: "salaries", mapping: "Payroll register, BD: calculated salary + commission. Performance bonus is excluded here." },
  { key: "bonus", label: "Bonus & Incentives", tab: "salaries", mapping: "Payroll register, USA + BD: performance bonus only, so it is counted once." },
  { key: "rent", label: "Office Rent – USA & BD", tab: null, mapping: "Expense register, category Office rent." },
  { key: "platform", label: "Platform Subscription Charge", tab: "subs", mapping: "Expense register, category Subscriptions." },
  { key: "utilities", label: "Utilities – USA & BD", tab: null, mapping: "Expense register, category Utilities." },
  { key: "office", label: "Office Expenses – USA & BD", tab: null, mapping: "Expense register, category Office expenses." },
  { key: "statutory", label: "Statutory Charges/Fines/Interest", tab: null, mapping: "Expense register, category Statutory charges." },
  { key: "promotion", label: "Business Promotion", tab: "subs", mapping: "Expense register, category Business promotion." },
  { key: "licenses", label: "Licenses, Permits & Regulatory Fees", tab: "subs", mapping: "Expense register, category Licences." },
  { key: "trip", label: "Business Trip – Package", tab: null, mapping: "Expense register, category Business trip." },
  { key: "insurance", label: "Business Insurance Expense", tab: "subs", mapping: "Expense register, category Business insurance." },
  { key: "bank", label: "Bank Charge", tab: null, mapping: "Expense register, category Bank charges." },
];

const sum = (rows: { amount: number }[]) => round2(rows.reduce((t, r) => t + r.amount, 0));

/** Months that have ledger activity up to the as-of date, newest first. */
export function pnlMonths(state: DemoState): string[] {
  const out: string[] = [];
  let p = parts("2026-12-01");
  const last = state.asOf.slice(0, 7);
  for (let guard = 0; guard < 36; guard++) {
    const m = ymd(p.y, p.m, 1).slice(0, 7);
    if (m > last) break;
    out.push(m);
    p = parts(ymd(p.y, p.m + 1, 1));
  }
  return out.reverse();
}

export function buildPnl(state: DemoState, month: string): Pnl {
  const from = `${month}-01`;
  const monthEnd = endOfMonth(from);
  const to = minDate(monthEnd, state.asOf);
  const partial = to < monthEnd;
  const empty = from > state.asOf;
  const mm = month.slice(2).replace("-", "");

  // Invoices and bills whose service period overlaps the month, for drill-through links.
  const docsFor = (partnerId: string, side: Side) =>
    state.docs
      .filter((d) => d.partnerId === partnerId && d.side === side && d.status !== "void" && d.periodStart !== null && d.periodEnd !== null && d.periodStart <= to && d.periodEnd >= from)
      .map((d) => ({ id: d.id, side: d.side, number: d.number }));

  const rev = { ringba: new Map<string, number>(), everflow: new Map<string, number>() };
  const cos = { ringba: new Map<string, number>(), everflow: new Map<string, number>() };
  if (!empty) {
    for (const e of eventIndex(state).all) {
      if (e.status !== "approved" || e.date < from || e.date > to) continue;
      const g = GROUP[e.network];
      const buyerId = CAMPAIGNS.find((c) => c.id === e.campaignId)?.buyerId;
      if (buyerId) rev[g].set(buyerId, (rev[g].get(buyerId) ?? 0) + e.revenue);
      cos[g].set(e.publisherId, (cos[g].get(e.publisherId) ?? 0) + e.payout);
    }
  }
  const list = (m: Map<string, number>, side: Side): PartnerAmount[] =>
    [...m.entries()]
      .map(([partnerId, amount]) => ({
        partnerId,
        name: (side === "AR" ? state.buyers : state.publishers).find((p) => p.id === partnerId)?.name ?? partnerId,
        amount: round2(amount),
        docs: docsFor(partnerId, side),
      }))
      .sort((a, b) => b.amount - a.amount);
  const revenueGroups = { ringba: list(rev.ringba, "AR"), everflow: list(rev.everflow, "AR") };
  const cosGroups = { everflow: list(cos.everflow, "AP"), ringba: list(cos.ringba, "AP") };
  const asRows = (rows: PartnerAmount[], prefix: string): PnlDetail[] =>
    rows.map((r) => ({ id: `${prefix}-${r.partnerId}`, date: to, name: r.name, ref: `Network ledger · ${from} to ${to}`, amount: r.amount, docs: r.docs }));

  const revenue: PnlLine[] = [
    { key: "rev_ringba", label: "Buyer Commission – Ringba & CallGrid", tab: "revenue", mapping: "Approved buyer revenue by service date on CallGrid campaigns (the demo has no Ringba traffic).", rows: asRows(revenueGroups.ringba, "rr"), amount: sum(revenueGroups.ringba) },
    { key: "rev_everflow", label: "Buyer Commission – Everflow & Lead Prosper", tab: "revenue", mapping: "Approved buyer revenue by service date on Everflow and LeadProsper campaigns.", rows: asRows(revenueGroups.everflow, "re"), amount: sum(revenueGroups.everflow) },
  ];
  const cosRows = [...asRows(cosGroups.everflow, "ce"), ...asRows(cosGroups.ringba, "cr")];
  const cogs: PnlLine[] = [
    { key: "cogs_pub", label: "Publisher Payments", tab: "cos", mapping: "Approved publisher payout by service date, all networks. Never revenue or profit.", rows: cosRows, amount: sum(cosRows) },
  ];

  // Payroll posts on the last day of the month, so a month-to-date statement has none yet.
  const payrollPosted = !empty && !partial;
  const payrollRows: PayrollRow[] = EMPLOYEES.map((e) => {
    const salary = e.salary;
    const commission = e.commission ? vary(month, `c${e.id}`, e.commission, 0.25) : 0;
    const bonus = e.bonus ? vary(month, `b${e.id}`, e.bonus, 0.3) : 0;
    return { id: e.id, name: e.name, role: e.role, country: e.country, salary, commission, bonus, gross: salary + commission + bonus };
  });
  const payDetail = (country: "USA" | "BD"): PnlDetail[] =>
    payrollPosted
      ? payrollRows.filter((r) => r.country === country).map((r) => ({ id: `pay-${r.id}`, date: monthEnd, name: `${r.name} · salary + commission`, ref: `PAY-${mm}-${r.id}`, amount: r.salary + r.commission, docs: [] }))
      : [];
  const bonusDetail: PnlDetail[] = payrollPosted
    ? payrollRows.filter((r) => r.bonus > 0).map((r) => ({ id: `bon-${r.id}`, date: monthEnd, name: `${r.name} · performance bonus`, ref: `PAY-${mm}-${r.id}`, amount: r.bonus, docs: [] }))
    : [];
  const expenseRows = (key: string): PnlDetail[] =>
    empty
      ? []
      : EXPENSES.filter((x) => x.key === key)
          .map((x, i) => ({ id: `exp-${key}-${i}`, date: `${month}-${String(x.day).padStart(2, "0")}`, name: x.name, ref: `EXP-${mm}-${key.slice(0, 3).toUpperCase()}${i + 1}`, amount: vary(month, x.name, x.base), docs: [] }))
          .filter((r) => r.date <= to);

  const opex: PnlLine[] = OPEX_LINES.map((l) => {
    const rows = l.key === "sal_usa" ? payDetail("USA") : l.key === "sal_bd" ? payDetail("BD") : l.key === "bonus" ? bonusDetail : expenseRows(l.key);
    return { ...l, rows, amount: sum(rows) };
  });

  const totalRevenue = sum(revenue);
  const totalCogs = sum(cogs);
  const grossProfit = round2(totalRevenue - totalCogs);
  const totalOpex = sum(opex);
  const netBeforeTax = round2(grossProfit - totalOpex);
  const incomeTax = netBeforeTax > 0 ? round2((netBeforeTax * TAX_RATE) / 100) : 0;
  return {
    month, from, to, partial, empty, revenue, totalRevenue, cogs, totalCogs, grossProfit,
    grossMargin: totalRevenue > 0 ? grossProfit / totalRevenue : null,
    opex, totalOpex, netBeforeTax, taxRate: TAX_RATE, incomeTax, netProfit: round2(netBeforeTax - incomeTax),
    revenueGroups, cosGroups,
    payroll: { posted: payrollPosted, period: `${from} to ${monthEnd}`, rows: payrollRows },
    preparedBy: PREPARED_BY,
    datePrepared: state.asOf,
  };
}

/** Accounting number format: thousands separators, negatives in parentheses. */
export function fmtAcct(n: number): string {
  const s = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(n));
  return n < 0 ? `(${s})` : s;
}
export function monthLabel(month: string): string {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
}

import { ChevronDown, ChevronRight, Download, Printer } from "lucide-react";
import { Fragment, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { endOfMonth, fmtDate, round2 } from "@/lib/acct/dates";
import { buildPnl, fmtAcct, monthLabel, pnlMonths, type PartnerAmount, type Pnl, type PnlLine, type PnlTab } from "@/lib/acct/pnl";
import type { PageSearch } from "@/lib/acct/search";
import { useDemo } from "@/lib/acct/store";
import { cn } from "@/lib/utils";

import { DocLink } from "./docs";
import { Pick, Pill, downloadCsv, labelCls } from "./ui";

const VIEWS = [
  { value: "statement", label: "P&L statement" },
  { value: "revenue", label: "Revenue Summary" },
  { value: "cos", label: "COS Summary" },
  { value: "salaries", label: "Salaries – USA & BD" },
  { value: "subs", label: "Subscriptions & Expenses" },
] as const;
type View = (typeof VIEWS)[number]["value"];

const sum = (rows: { amount: number }[]) => round2(rows.reduce((t, r) => t + r.amount, 0));
const num = "text-right tabular-nums";

function Amount({ n, className }: { n: number; className?: string }) {
  return <span className={cn(n < 0 && "text-destructive", className)}>{fmtAcct(n)}</span>;
}

export function PnlReport({ search, setSearch }: { search: PageSearch; setSearch: (patch: PageSearch) => void }) {
  const { state } = useDemo();
  const months = useMemo(() => pnlMonths(state), [state]);
  const fallback = months.find((m) => endOfMonth(`${m}-01`) <= state.asOf) ?? months[0] ?? "2026-12";
  const month = months.find((m) => m === search.month) ?? fallback;
  const view: View = VIEWS.find((v) => v.value === search.view)?.value ?? "statement";
  const pnl = useMemo(() => buildPnl(state, month), [state, month]);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const years = [...new Set(months.map((m) => m.slice(0, 4)))];
  const year = month.slice(0, 4);
  const period = `${monthLabel(month)}${pnl.partial ? ` · month to date through ${fmtDate(pnl.to)}` : ""}`;
  const go = (v: PnlTab) => setSearch({ view: v });
  const toggle = (k: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  const exportCsv = () => {
    const rows: (string | number)[][] = [["RAY ADVERTISING LLC (demo, fictional amounts)"], [VIEWS.find((v) => v.value === view)?.label ?? "", period, "Amount in USD, accrual basis"], []];
    if (view === "statement") {
      rows.push(["Line", "Amount"]);
      rows.push(["Revenue", ""], ...pnl.revenue.map((l) => [l.label, l.amount.toFixed(2)]), ["Total Revenue", pnl.totalRevenue.toFixed(2)]);
      rows.push(["Cost of Sales", ""], ...pnl.cogs.map((l) => [l.label, l.amount.toFixed(2)]), ["Total Cost of Goods Sold", pnl.totalCogs.toFixed(2)]);
      rows.push(["Gross Profit", pnl.grossProfit.toFixed(2)], ["Gross Margin %", pnl.grossMargin === null ? "" : (pnl.grossMargin * 100).toFixed(1)]);
      rows.push(["Operating Expenses", ""], ...pnl.opex.map((l) => [l.label, l.amount.toFixed(2)]), ["Total Operating Expense", pnl.totalOpex.toFixed(2)]);
      rows.push(["Net Income Before Tax", pnl.netBeforeTax.toFixed(2)], ["Income Taxes", pnl.incomeTax.toFixed(2)], ["NET PROFIT/(LOSS)", pnl.netProfit.toFixed(2)]);
      rows.push([], ["Prepared by", pnl.preparedBy], ["Date prepared", pnl.datePrepared]);
    } else if (view === "revenue" || view === "cos") {
      const groups: [string, PartnerAmount[]][] =
        view === "revenue"
          ? [["Ringba & CallGrid", pnl.revenueGroups.ringba], ["Everflow & Lead Prosper", pnl.revenueGroups.everflow]]
          : [["Everflow (incl. Lead Prosper)", pnl.cosGroups.everflow], ["Ringba & CallGrid", pnl.cosGroups.ringba]];
      rows.push(["Group", view === "revenue" ? "Buyer" : "Publisher", "Amount", "Documents"]);
      for (const [g, list] of groups) {
        for (const r of list) rows.push([g, r.name, r.amount.toFixed(2), r.docs.map((d) => d.number).join(" ")]);
        rows.push([g, "Total", sum(list).toFixed(2), ""]);
      }
    } else if (view === "salaries") {
      rows.push(["Country", "Employee (fictional)", "Role", "Calculated salary", "Commission", "Performance bonus", "Total gross salary"]);
      if (pnl.payroll.posted) for (const r of pnl.payroll.rows) rows.push([r.country, r.name, r.role, r.salary.toFixed(2), r.commission.toFixed(2), r.bonus.toFixed(2), r.gross.toFixed(2)]);
    } else {
      rows.push(["Group", "Name", "Reference", "Amount"]);
      for (const k of ["platform", "promotion", "licenses", "insurance"]) {
        const l = pnl.opex.find((x) => x.key === k);
        if (!l) continue;
        for (const r of l.rows) rows.push([l.label, r.name, r.ref, r.amount.toFixed(2)]);
        rows.push([l.label, "Total", "", l.amount.toFixed(2)]);
      }
    }
    downloadCsv(`ray-advertising-demo-pnl-${view}-${month}.csv`, rows);
    toast.success("CSV exported", { description: "Fictional demo amounts." });
  };

  const Title = ({ sub }: { sub: string }) => (
    <div className="mb-5 text-center">
      <div className="text-[15px] font-semibold tracking-wide">RAY ADVERTISING LLC</div>
      <div className="text-[13px] font-medium">{sub}</div>
      <div className="text-xs text-muted-foreground">{period}</div>
      <div className="text-[11px] text-muted-foreground">Amount in USD · accrual basis · fictional demo amounts</div>
    </div>
  );

  const lineRow = (l: PnlLine): ReactNode => {
    const isOpen = open.has(l.key);
    return (
      <Fragment key={l.key}>
        <tr className="border-b border-border/50">
          <td className="py-1.5 pl-4 pr-2">
            <span className="flex items-center gap-1.5">
              <button type="button" aria-expanded={isOpen} aria-label={`${isOpen ? "Hide" : "Show"} ledger for ${l.label}`} onClick={() => toggle(l.key)} className="rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring print:hidden">
                {isOpen ? <ChevronDown className="size-3.5" strokeWidth={1.5} /> : <ChevronRight className="size-3.5" strokeWidth={1.5} />}
              </button>
              {l.tab ? (
                <button type="button" onClick={() => l.tab && go(l.tab)} className="rounded-sm text-left hover:text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring">
                  {l.label}
                </button>
              ) : (
                l.label
              )}
            </span>
          </td>
          <td className={cn("py-1.5 pr-4", num)}><Amount n={l.amount} /></td>
        </tr>
        {isOpen ? (
          <tr className="border-b border-border/50 bg-muted/40">
            <td colSpan={2} className="px-4 py-2 pl-10">
              <p className="mb-1.5 text-[11px] text-muted-foreground">Mapping: {l.mapping}</p>
              {l.rows.length === 0 ? <p className="text-[11px] text-muted-foreground">No entries posted in this period.</p> : null}
              <table className="w-full text-[11px]">
                <tbody>
                  {l.rows.map((r) => (
                    <tr key={r.id} className="border-t border-border/50">
                      <td className="whitespace-nowrap py-1 pr-3 tabular-nums text-muted-foreground">{fmtDate(r.date)}</td>
                      <td className="py-1 pr-3">{r.name}</td>
                      <td className="py-1 pr-3 text-muted-foreground">
                        {r.docs.length ? (
                          <span className="flex flex-wrap gap-x-2">
                            {r.docs.map((d) => <DocLink key={d.id} doc={d} className="text-primary">{d.number}</DocLink>)}
                          </span>
                        ) : (
                          r.ref
                        )}
                      </td>
                      <td className={cn("py-1", num)}>{fmtAcct(r.amount)}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-border font-medium">
                    <td colSpan={3} className="py-1">Ledger total · reconciles to the line</td>
                    <td className={cn("py-1", num)}>{fmtAcct(sum(l.rows))}</td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        ) : null}
      </Fragment>
    );
  };
  const section = (t: string) => (
    <tr><td colSpan={2} className="px-4 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t}</td></tr>
  );
  const total = (label: string, n: number, strong = false) => (
    <tr className={cn("border-t border-foreground/40 font-semibold", strong && "border-t-2 border-b-2 border-foreground/60 text-[13px]")}>
      <td className="px-4 py-2">{label}</td>
      <td className={cn("py-2 pr-4", num)}><Amount n={n} /></td>
    </tr>
  );

  const groupTable = (title: string, who: string, rows: PartnerAmount[]) => (
    <div className="min-w-0">
      <div className="mb-1 text-xs font-semibold">{title}</div>
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
            <th className="py-1.5 text-left font-medium">{who}</th>
            <th className="py-1.5 text-left font-medium">Documents</th>
            <th className="py-1.5 text-right font-medium">{who === "Buyer" ? "Revenue" : "Amount"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.partnerId} className="border-b border-border/50">
              <td className="py-1.5 pr-2">{r.name}</td>
              <td className="py-1.5 pr-2 text-[11px] text-muted-foreground">
                {r.docs.length ? <span className="flex flex-wrap gap-x-2">{r.docs.map((d) => <DocLink key={d.id} doc={d} className="text-primary">{d.number}</DocLink>)}</span> : "Not yet billed"}
              </td>
              <td className={cn("py-1.5", num)}>{fmtAcct(r.amount)}</td>
            </tr>
          ))}
          {rows.length === 0 ? <tr><td colSpan={3} className="py-3 text-muted-foreground">No activity in this period.</td></tr> : null}
          <tr className="border-t border-foreground/40 font-semibold">
            <td colSpan={2} className="py-2">Total</td>
            <td className={cn("py-2", num)}>{fmtAcct(sum(rows))}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
  const reconcile = (items: [string, number, number][]) => (
    <div className="mt-5 rounded-md border border-border p-3 text-xs">
      <div className={`${labelCls} mb-1`}>Reconciliation to the P&L statement</div>
      {items.map(([label, detail, line]) => (
        <div key={label} className="flex flex-wrap justify-between gap-2 py-0.5 tabular-nums">
          <span>{label}</span>
          <span>
            detail {fmtAcct(detail)} · statement {fmtAcct(line)} · <span className={Math.abs(detail - line) < 0.005 ? "text-primary" : "text-destructive"}>{Math.abs(detail - line) < 0.005 ? "reconciled" : `difference ${fmtAcct(round2(detail - line))}`}</span>
          </span>
        </div>
      ))}
    </div>
  );
  const lineAmt = (k: string) => [...pnl.revenue, ...pnl.cogs, ...pnl.opex].find((l) => l.key === k)?.amount ?? 0;

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 border-b border-border p-3 print:hidden">
        <label className="block w-[150px]">
          <span className={`${labelCls} mb-1 block`}>Month</span>
          <Pick label="Report month" value={month} onChange={(v) => setSearch({ month: v })} options={months.filter((m) => m.startsWith(year)).map((m) => ({ value: m, label: monthLabel(m).split(" ")[0] ?? m }))} />
        </label>
        <label className="block w-[110px]">
          <span className={`${labelCls} mb-1 block`}>Year</span>
          <Pick label="Report year" value={year} onChange={(v) => setSearch({ month: months.find((m) => m.startsWith(v)) })} options={years.map((y) => ({ value: y, label: y }))} />
        </label>
        <div className="flex flex-wrap items-center gap-1.5 pb-1.5">
          <Pill>USD</Pill>
          <Pill>Accrual basis</Pill>
          <Pill>All entities</Pill>
          <Pill tone="warning">DEMO · fictional</Pill>
        </div>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="outline" className="border-border bg-transparent" onClick={exportCsv}><Download strokeWidth={1.5} /> Export CSV</Button>
          <Button size="sm" variant="outline" className="border-border bg-transparent" onClick={() => window.print()}><Printer strokeWidth={1.5} /> Print</Button>
        </div>
      </div>
      <div role="tablist" aria-label="P&L views" className="flex flex-wrap gap-1 border-b border-border px-3 py-2 print:hidden">
        {VIEWS.map((v) => (
          <button key={v.value} role="tab" type="button" aria-selected={view === v.value} onClick={() => setSearch({ view: v.value })} className={cn("h-7 rounded-md px-2.5 text-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring", view === v.value ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}>
            {v.label}
          </button>
        ))}
      </div>

      <div className="print-light mx-auto max-w-[860px] p-5 sm:p-8">
        {view === "statement" ? (
          <>
            <Title sub="Profit & Loss Statement" />
            <table className="w-full text-xs">
              <tbody>
                {section("Revenue")}
                {pnl.revenue.map(lineRow)}
                {total("Total Revenue", pnl.totalRevenue)}
                {section("Cost of Sales")}
                {pnl.cogs.map(lineRow)}
                {total("Total Cost of Goods Sold", pnl.totalCogs)}
                {total("Gross Profit", pnl.grossProfit, true)}
                <tr className="text-muted-foreground">
                  <td className="px-4 py-1.5">Gross Margin %</td>
                  <td className={cn("py-1.5 pr-4", num)}>{pnl.grossMargin === null ? "—" : `${(pnl.grossMargin * 100).toFixed(1)}%`}</td>
                </tr>
                {section("Operating Expenses")}
                {pnl.opex.map(lineRow)}
                {total("Total Operating Expense", pnl.totalOpex)}
                {total("Net Income Before Tax", pnl.netBeforeTax)}
                <tr className="border-b border-border/50">
                  <td className="px-4 py-1.5">Income Taxes <span className="text-[11px] text-muted-foreground">· demo provision {pnl.taxRate}% of positive income</span></td>
                  <td className={cn("py-1.5 pr-4", num)}><Amount n={pnl.incomeTax} /></td>
                </tr>
                {total("NET PROFIT/(LOSS)", pnl.netProfit, true)}
              </tbody>
            </table>
            {pnl.partial ? <p className="mt-3 text-[11px] text-muted-foreground">Month to date: payroll posts on the last day of the month, and expenses dated after {fmtDate(pnl.to)} are not included yet.</p> : null}
            <div className="mt-6 grid grid-cols-2 gap-6 text-xs">
              <div><div className="text-[11px] text-muted-foreground">Prepared by</div><div className="mt-4 border-t border-border pt-1">{pnl.preparedBy}</div></div>
              <div><div className="text-[11px] text-muted-foreground">Date prepared</div><div className="mt-4 border-t border-border pt-1">{fmtDate(pnl.datePrepared)}</div></div>
            </div>
            <p className="mt-4 text-[11px] text-muted-foreground">Format and category structure only. Every amount, partner, employee and vendor is fictional. Revenue and publisher cost come from the demo network ledger by service date, not from the Wovo operations snapshot.</p>
          </>
        ) : null}

        {view === "revenue" ? (
          <>
            <Title sub="Revenue Summary" />
            <div className="grid gap-6 md:grid-cols-2">
              {groupTable("Ringba & CallGrid", "Buyer", pnl.revenueGroups.ringba)}
              {groupTable("Everflow & Lead Prosper", "Buyer", pnl.revenueGroups.everflow)}
            </div>
            {reconcile([
              ["Buyer Commission – Ringba & CallGrid", sum(pnl.revenueGroups.ringba), lineAmt("rev_ringba")],
              ["Buyer Commission – Everflow & Lead Prosper", sum(pnl.revenueGroups.everflow), lineAmt("rev_everflow")],
            ])}
            <p className="mt-3 text-[11px] text-muted-foreground">Accrual: revenue earned in the month by service date. Linked invoices may bill it later, in another period, or carry held amounts that are excluded here.</p>
          </>
        ) : null}

        {view === "cos" ? (
          <>
            <Title sub="COS Summary" />
            <div className="grid gap-6 md:grid-cols-2">
              {groupTable("Everflow (incl. Lead Prosper)", "Publisher", pnl.cosGroups.everflow)}
              {groupTable("Ringba & CallGrid", "Publisher", pnl.cosGroups.ringba)}
            </div>
            {reconcile([["Publisher Payments", round2(sum(pnl.cosGroups.everflow) + sum(pnl.cosGroups.ringba)), lineAmt("cogs_pub")]])}
            <p className="mt-3 text-[11px] text-muted-foreground">Accrual: approved publisher payout for the month by service date, whether or not the bill has been paid.</p>
          </>
        ) : null}

        {view === "salaries" ? (
          <>
            <Title sub="Salaries – USA & BD" />
            <p className="mb-3 text-xs text-muted-foreground">Payroll period {pnl.payroll.period}. Employees and amounts are fictional.</p>
            {!pnl.payroll.posted ? (
              <p className="rounded-md border border-border p-3 text-xs">Payroll for this month has not been posted yet. It posts on the last day of the month.</p>
            ) : (
              (["USA", "BD"] as const).map((c) => {
                const rows = pnl.payroll.rows.filter((r) => r.country === c);
                const t = (f: (r: (typeof rows)[number]) => number) => rows.reduce((s, r) => s + f(r), 0);
                return (
                  <div key={c} className="mb-5 overflow-x-auto">
                    <div className="mb-1 text-xs font-semibold">{c === "USA" ? "United States" : "Bangladesh"}</div>
                    <table className="w-full min-w-[560px] text-xs">
                      <thead>
                        <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                          <th className="py-1.5 text-left font-medium">Employee</th>
                          <th className="py-1.5 text-right font-medium">Calculated salary</th>
                          <th className="py-1.5 text-right font-medium">Commission</th>
                          <th className="py-1.5 text-right font-medium">Performance bonus</th>
                          <th className="py-1.5 text-right font-medium">Total gross salary</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => (
                          <tr key={r.id} className="border-b border-border/50">
                            <td className="py-1.5">{r.name} <span className="text-[11px] text-muted-foreground">· {r.role}</span></td>
                            <td className={cn("py-1.5", num)}>{fmtAcct(r.salary)}</td>
                            <td className={cn("py-1.5", num)}>{fmtAcct(r.commission)}</td>
                            <td className={cn("py-1.5", num)}>{fmtAcct(r.bonus)}</td>
                            <td className={cn("py-1.5", num)}>{fmtAcct(r.gross)}</td>
                          </tr>
                        ))}
                        <tr className="border-t border-foreground/40 font-semibold">
                          <td className="py-2">Total {c}</td>
                          <td className={cn("py-2", num)}>{fmtAcct(t((r) => r.salary))}</td>
                          <td className={cn("py-2", num)}>{fmtAcct(t((r) => r.commission))}</td>
                          <td className={cn("py-2", num)}>{fmtAcct(t((r) => r.bonus))}</td>
                          <td className={cn("py-2", num)}>{fmtAcct(t((r) => r.gross))}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                );
              })
            )}
            {pnl.payroll.posted
              ? reconcile([
                  ["Salaries – USA (salary + commission)", pnl.payroll.rows.filter((r) => r.country === "USA").reduce((s, r) => s + r.salary + r.commission, 0), lineAmt("sal_usa")],
                  ["Salaries – BD (salary + commission)", pnl.payroll.rows.filter((r) => r.country === "BD").reduce((s, r) => s + r.salary + r.commission, 0), lineAmt("sal_bd")],
                  ["Bonus & Incentives (performance bonus, both countries)", pnl.payroll.rows.reduce((s, r) => s + r.bonus, 0), lineAmt("bonus")],
                  ["Total gross salary = the three lines together", pnl.payroll.rows.reduce((s, r) => s + r.gross, 0), round2(lineAmt("sal_usa") + lineAmt("sal_bd") + lineAmt("bonus"))],
                ])
              : null}
          </>
        ) : null}

        {view === "subs" ? (
          <>
            <Title sub="Subscriptions & Expenses" />
            <div className="grid gap-6 md:grid-cols-2">
              {(["platform", "promotion", "licenses", "insurance"] as const).map((k) => {
                const l = pnl.opex.find((x) => x.key === k);
                if (!l) return null;
                const head = k === "platform" ? "Subscription" : k === "promotion" ? "Business promotion" : k === "licenses" ? "License" : "Business insurance";
                return (
                  <div key={k} className="min-w-0">
                    <div className="mb-1 text-xs font-semibold">{l.label}</div>
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                          <th className="py-1.5 text-left font-medium">{head} name</th>
                          <th className="py-1.5 text-right font-medium">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {l.rows.map((r) => (
                          <tr key={r.id} className="border-b border-border/50">
                            <td className="py-1.5 pr-2">{r.name} <span className="text-[11px] text-muted-foreground">· {r.ref}</span></td>
                            <td className={cn("py-1.5", num)}>{fmtAcct(r.amount)}</td>
                          </tr>
                        ))}
                        {l.rows.length === 0 ? <tr><td colSpan={2} className="py-3 text-muted-foreground">Nothing posted in this period.</td></tr> : null}
                        <tr className="border-t border-foreground/40 font-semibold">
                          <td className="py-2">Total</td>
                          <td className={cn("py-2", num)}>{fmtAcct(l.amount)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
            {reconcile((["platform", "promotion", "licenses", "insurance"] as const).map((k) => { const l = pnl.opex.find((x) => x.key === k); return [l?.label ?? k, sum(l?.rows ?? []), l?.amount ?? 0] as [string, number, number]; }))}
          </>
        ) : null}
      </div>
    </div>
  );
}

export type { Pnl };

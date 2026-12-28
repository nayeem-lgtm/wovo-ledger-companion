import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DocLink } from "@/components/wovo/docs";
import { PnlReport } from "@/components/wovo/pnl";
import { DataTable, DocStatus, PageHeader, Panel, TabBar, downloadCsv, inputCls, labelCls, type Column } from "@/components/wovo/ui";
import { fmtDate, fmtMoney, fmtShort, isValidDate } from "@/lib/acct/dates";
import { agingItems, cashflow, findPartner, networkReport, type AgingItem } from "@/lib/acct/engine";
import { pageHead } from "@/lib/acct/head";
import { parseSearch } from "@/lib/acct/search";
import { useDemo } from "@/lib/acct/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/accounting/reports")({
  validateSearch: parseSearch,
  head: () => pageHead("Reports", "Aging, network profitability and cashflow reports with CSV export, on fictional demo data."),
  component: Reports,
});

const TABS = ["pnl", "ar", "ap", "network", "cashflow"] as const;
type Tab = (typeof TABS)[number];

function Reports() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { state } = useDemo();
  const tab: Tab = TABS.find((t) => t === search.tab) ?? "pnl";
  const [from, setFrom] = useState("2026-12-01");
  const [to, setTo] = useState(state.asOf);
  const aging = useMemo(() => agingItems(state, tab === "ap" ? "AP" : "AR").sort((a, b) => b.view.daysPastDue - a.view.daysPastDue), [state, tab]);
  const net = useMemo(() => networkReport(state, isValidDate(from) ? from : "2026-12-01", isValidDate(to) ? to : state.asOf), [state, from, to]);
  const flow = useMemo(() => cashflow(state, 8), [state]);
  const name = (id: string) => findPartner(state, id)?.name ?? id;

  const exportCsv = () => {
    if (tab === "pnl") return;
    if (tab === "ar" || tab === "ap") {
      downloadCsv(`wovo-demo-${tab}-aging-${state.asOf}.csv`, [
        ["Document", "Partner", "Issue date", "Due date", "Days past due", "Bucket", "Currency", "Balance"],
        ...aging.map((i) => [i.doc.number, name(i.doc.partnerId), i.doc.issueDate, i.doc.dueDate, Math.max(i.view.daysPastDue, 0), i.bucket, i.doc.currency, i.view.balance.toFixed(2)]),
      ]);
    } else if (tab === "network") {
      downloadCsv(`wovo-demo-network-${from}-${to}.csv`, [["Network", "Revenue", "Publisher cost", "Gross profit", "Margin %"], ...net.map((n) => [n.name, n.revenue.toFixed(2), n.payout.toFixed(2), n.profit.toFixed(2), n.revenue ? ((n.profit / n.revenue) * 100).toFixed(1) : "0"])]);
    } else {
      downloadCsv(`wovo-demo-cashflow-${state.asOf}.csv`, [
        ["Week", "AR due", "AR projected", "AP due", "AP projected", "Net"],
        ...flow.map((w) => [w.start ? `${w.start} to ${w.end}` : "Overdue", w.arDue.toFixed(2), w.arProjected.toFixed(2), w.apDue.toFixed(2), w.apProjected.toFixed(2), (w.arDue + w.arProjected - w.apDue - w.apProjected).toFixed(2)]),
      ]);
    }
    toast.success("CSV exported", { description: "Fictional demo data." });
  };

  const agingCols: Column<AgingItem>[] = [
    { key: "doc", header: "Document", sort: (i) => i.doc.number, cell: (i) => <DocLink doc={i.doc}>{i.doc.number}</DocLink> },
    { key: "partner", header: "Partner", sort: (i) => name(i.doc.partnerId), cell: (i) => name(i.doc.partnerId) },
    { key: "due", header: "Due", sort: (i) => i.doc.dueDate, cell: (i) => <span className="whitespace-nowrap tabular-nums">{fmtDate(i.doc.dueDate)}</span> },
    { key: "days", header: "Days past due", align: "right", sort: (i) => i.view.daysPastDue, cell: (i) => Math.max(i.view.daysPastDue, 0) },
    { key: "bucket", header: "Bucket", sort: (i) => i.bucket, cell: (i) => i.bucket },
    { key: "status", header: "Status", cell: (i) => <DocStatus view={i.view} /> },
    { key: "balance", header: "Balance", align: "right", sort: (i) => i.base, cell: (i) => fmtMoney(i.view.balance, i.doc.currency) },
  ];
  const totalNet = net.reduce((t, n) => ({ revenue: t.revenue + n.revenue, payout: t.payout + n.payout, profit: t.profit + n.profit }), { revenue: 0, payout: 0, profit: 0 });

  return (
    <div>
      <div className="print:hidden"><PageHeader title="Reports" subtitle={`As of ${fmtDate(state.asOf)}. Exports contain fictional demo data only.`} actions={tab === "pnl" ? undefined : <Button size="sm" variant="outline" className="border-border bg-transparent" onClick={exportCsv}><Download strokeWidth={1.5} /> Export CSV</Button>} /></div>
      <Panel bodyClassName="p-0" className="print:border-0 print:shadow-none">
        <div className="px-3 pt-1 print:hidden">
          <TabBar value={tab} onChange={(v) => void navigate({ to: ".", search: (prev) => ({ ...prev, tab: v }), replace: true })} tabs={[{ value: "pnl", label: "Profit & Loss" }, { value: "ar", label: "AR aging" }, { value: "ap", label: "AP aging" }, { value: "network", label: "Revenue, cost and profit by network" }, { value: "cashflow", label: "Cashflow forecast" }]} />
        </div>
        {tab === "pnl" ? <PnlReport search={search} setSearch={(patch) => void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true })} /> : null}
        {tab === "ar" || tab === "ap" ? <DataTable columns={agingCols} rows={aging} rowKey={(i) => i.doc.id} empty="No open balances." /> : null}
        {tab === "network" ? (
          <div>
            <div className="flex flex-wrap items-end gap-3 border-b border-border p-4">
              <label><span className={`${labelCls} mb-1 block`}>From</span><input type="date" className={cn(inputCls, "w-[150px]")} value={from} min="2026-12-01" onChange={(e) => setFrom(e.target.value)} /></label>
              <label><span className={`${labelCls} mb-1 block`}>To</span><input type="date" className={cn(inputCls, "w-[150px]")} value={to} max={state.asOf} onChange={(e) => setTo(e.target.value)} /></label>
              <p className="text-xs text-muted-foreground">Approved events only, counted once per unique event ID. USD.</p>
            </div>
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="border-b border-border text-[10px] font-mono uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="px-4 py-2 text-left font-medium">Network</th>
                  <th className="px-3 py-2 text-right font-medium">Revenue</th>
                  <th className="px-3 py-2 text-right font-medium">Publisher cost</th>
                  <th className="px-3 py-2 text-right font-medium">Gross profit</th>
                  <th className="px-4 py-2 text-right font-medium">Margin</th>
                </tr>
              </thead>
              <tbody>
                {net.map((n) => (
                  <tr key={n.network} className="border-b border-border/60">
                    <td className="px-4 py-2 font-medium">{n.name}</td>
                    <td className="px-3 py-2 text-right">{fmtMoney(n.revenue)}</td>
                    <td className="px-3 py-2 text-right">{fmtMoney(n.payout)}</td>
                    <td className="px-3 py-2 text-right text-primary">{fmtMoney(n.profit)}</td>
                    <td className="px-4 py-2 text-right">{n.revenue ? `${((n.profit / n.revenue) * 100).toFixed(1)}%` : "—"}</td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <td className="px-4 py-2">Total</td>
                  <td className="px-3 py-2 text-right">{fmtMoney(totalNet.revenue)}</td>
                  <td className="px-3 py-2 text-right">{fmtMoney(totalNet.payout)}</td>
                  <td className="px-3 py-2 text-right text-primary">{fmtMoney(totalNet.profit)}</td>
                  <td className="px-4 py-2 text-right">{totalNet.revenue ? `${((totalNet.profit / totalNet.revenue) * 100).toFixed(1)}%` : "—"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : null}
        {tab === "cashflow" ? (
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b border-border text-[10px] font-mono uppercase tracking-[0.1em] text-muted-foreground">
                <th className="px-4 py-2 text-left font-medium">Week</th>
                <th className="px-3 py-2 text-right font-medium">AR due</th>
                <th className="px-3 py-2 text-right font-medium">AR projected</th>
                <th className="px-3 py-2 text-right font-medium">AP due</th>
                <th className="px-3 py-2 text-right font-medium">AP projected</th>
                <th className="px-4 py-2 text-right font-medium">Net</th>
              </tr>
            </thead>
            <tbody>
              {flow.map((w, i) => {
                const n = w.arDue + w.arProjected - w.apDue - w.apProjected;
                return (
                  <tr key={i} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-2">{w.start ? `${fmtShort(w.start)} – ${fmtDate(w.end)}` : "Overdue (past due date)"}</td>
                    <td className="px-3 py-2 text-right">{fmtMoney(w.arDue)}</td>
                    <td className="px-3 py-2 text-right text-muted-foreground">{fmtMoney(w.arProjected)}</td>
                    <td className="px-3 py-2 text-right">{fmtMoney(w.apDue)}</td>
                    <td className="px-3 py-2 text-right text-muted-foreground">{fmtMoney(w.apProjected)}</td>
                    <td className={cn("px-4 py-2 text-right font-medium", n < 0 ? "text-destructive" : "text-primary")}>{fmtMoney(n)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : null}
      </Panel>
    </div>
  );
}

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Download, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { PartnerLink } from "@/components/wovo/docs";
import { NeedsTerms } from "@/components/wovo/terms";
import { DataTable, PageHeader, Panel, Pick, Pill, Segmented, TierTag, downloadCsv, inputCls, labelCls, type Column } from "@/components/wovo/ui";
import { NETWORKS, STAFF, staffName } from "@/lib/acct/data";
import { fmtMoney } from "@/lib/acct/dates";
import { outstanding, partnerStats, termsLabel } from "@/lib/acct/engine";
import { pageHead } from "@/lib/acct/head";
import { useDemo } from "@/lib/acct/store";

export const Route = createFileRoute("/publishers/")({
  head: () => pageHead("Publishers", "Publisher directory with tier, manager and payment terms, on fictional demo data."),
  component: Publishers,
});

const WINDOWS = [{ value: "7", label: "7d" }, { value: "30", label: "30d" }, { value: "90", label: "90d" }];

function Publishers() {
  const { state } = useDemo();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [tier, setTier] = useState("all");
  const [manager, setManager] = useState("all");
  const [days, setDays] = useState("30");
  const rows = useMemo(
    () => state.publishers.map((p) => ({ p, stats: partnerStats(state, p, Number(days)), out: outstanding(state, p.id) })),
    [state, days],
  );
  const filtered = rows.filter(
    (r) =>
      (status === "all" || r.p.status === status) &&
      (tier === "all" || r.p.tier === tier) &&
      (manager === "all" || r.p.managerId === manager) &&
      (!q || `${r.p.name} ${r.p.id} ${r.p.contact.name}`.toLowerCase().includes(q.toLowerCase())),
  );
  type Row = (typeof rows)[number];
  const w = `${days}d`;
  const cols: Column<Row>[] = [
    {
      key: "name",
      header: "Publisher",
      sort: (r) => r.p.name,
      cell: (r) => (
        <div className="min-w-0">
          <PartnerLink id={r.p.id} kind="publisher" className="whitespace-nowrap font-medium">{r.p.name}</PartnerLink>
          <div className="whitespace-nowrap font-mono text-[11px] text-muted-foreground">{r.p.id.toUpperCase()} · {r.p.contact.name}</div>
        </div>
      ),
    },
    { key: "status", header: "Status", sort: (r) => r.p.status, cell: (r) => <Pill tone={r.p.status === "Active" ? "success" : r.p.status === "Paused" ? "danger" : "warning"}>{r.p.status}</Pill> },
    { key: "tier", header: "Tier", sort: (r) => r.p.tier, cell: (r) => <TierTag tier={r.p.tier} /> },
    { key: "manager", header: "AM", sort: (r) => staffName(r.p.managerId), cell: (r) => <span className="whitespace-nowrap text-muted-foreground">{staffName(r.p.managerId)}</span> },
    { key: "terms", header: "Payment terms", cell: (r) => (<span className="inline-flex flex-wrap items-center gap-1 whitespace-nowrap">{r.p.terms ? termsLabel(r.p.terms) : <NeedsTerms />}{r.p.complianceHold ? <Pill tone="danger">Hold</Pill> : null}</span>) },
    { key: "rev", header: `Revenue / ${w}`, align: "right", sort: (r) => r.stats.revenue, cell: (r) => fmtMoney(r.stats.revenue) },
    { key: "pay", header: `Payout / ${w}`, align: "right", sort: (r) => r.stats.payout, cell: (r) => fmtMoney(r.stats.payout) },
    { key: "profit", header: `Profit / ${w}`, align: "right", sort: (r) => r.stats.profit, cell: (r) => fmtMoney(r.stats.profit) },
    { key: "out", header: "Payable", align: "right", sort: (r) => r.out.balance, cell: (r) => fmtMoney(r.out.balance, r.out.currency) },
  ];
  const exportCsv = () =>
    downloadCsv("wovo-demo-publishers.csv", [
      ["Publisher", "ID", "Status", "Tier", "Manager", "Networks", "Payment terms", `Revenue ${w}`, `Payout ${w}`, `Profit ${w}`, "Payable"],
      ...filtered.map((r) => [r.p.name, r.p.id, r.p.status, r.p.tier, staffName(r.p.managerId), r.p.networks.map((n) => NETWORKS[n.network].name).join(" / "), r.p.terms ? termsLabel(r.p.terms) : "Needs terms", r.stats.revenue, r.stats.payout, r.stats.profit, r.out.balance]),
    ]);
  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Publishers"
        subtitle={`${filtered.length} of ${rows.length} publishers match · fictional demo records`}
        actions={
          <Button size="sm" variant="outline" className="border-border bg-transparent" onClick={exportCsv}>
            <Download strokeWidth={1.5} /> Export
          </Button>
        }
      />
      <div className="mb-4 space-y-4 rounded-lg border border-border bg-card p-4">
        <div className="relative w-full md:w-[55%]">
          <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" strokeWidth={1.5} />
          <input aria-label="Search publishers" placeholder="Search by name, ID or contact" className={`${inputCls} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <div><div className={`${labelCls} mb-1.5`}>Window</div><Segmented label="Stats window" value={days} onChange={setDays} options={WINDOWS} /></div>
          <div><div className={`${labelCls} mb-1.5`}>Status</div><Segmented label="Status" value={status} onChange={setStatus} options={[{ value: "all", label: "All" }, ...["Active", "Paused", "Pending"].map((s) => ({ value: s, label: s }))]} /></div>
          <div><div className={`${labelCls} mb-1.5`}>Tier</div><Segmented label="Tier" value={tier} onChange={setTier} options={[{ value: "all", label: "All" }, { value: "Platinum", label: "S" }, { value: "Gold", label: "A" }, { value: "Silver", label: "B" }, { value: "Bronze", label: "3" }]} /></div>
          <div className="w-48"><div className={`${labelCls} mb-1.5`}>AM</div><Pick label="Affiliate manager" value={manager} onChange={setManager} options={[{ value: "all", label: "All managers" }, ...STAFF.filter((s) => s.team === "affiliate").map((s) => ({ value: s.id, label: s.name }))]} /></div>
        </div>
      </div>
      <Panel bodyClassName="p-0">
        <DataTable columns={cols} rows={filtered} rowKey={(r) => r.p.id} rowLabel={(r) => `Open ${r.p.name}`} onRowClick={(r) => void navigate({ to: "/publishers/$id", params: { id: r.p.id } })} />
      </Panel>
    </div>
  );
}

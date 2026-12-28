import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { PartnerLink } from "@/components/wovo/docs";
import { NeedsTerms } from "@/components/wovo/terms";
import { DataTable, PageHeader, Panel, Pick, Pill, inputCls, type Column } from "@/components/wovo/ui";
import { NETWORKS, staffName } from "@/lib/acct/data";
import { fmtMoney } from "@/lib/acct/dates";
import { outstanding, partnerStats, termsLabel } from "@/lib/acct/engine";
import { pageHead } from "@/lib/acct/head";
import { useDemo } from "@/lib/acct/store";

export const Route = createFileRoute("/publishers/")({
  head: () => pageHead("Publishers", "Publisher directory with tier, manager and payment terms, on fictional demo data."),
  component: Publishers,
});

function Publishers() {
  const { state } = useDemo();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [tier, setTier] = useState("all");
  const rows = useMemo(
    () => state.publishers.map((p) => ({ p, stats: partnerStats(state, p, 30), out: outstanding(state, p.id) })),
    [state],
  );
  const filtered = rows.filter((r) => (status === "all" || r.p.status === status) && (tier === "all" || r.p.tier === tier) && (!q || r.p.name.toLowerCase().includes(q.toLowerCase())));
  type Row = (typeof rows)[number];
  const cols: Column<Row>[] = [
    { key: "name", header: "Publisher", sort: (r) => r.p.name, cell: (r) => <PartnerLink id={r.p.id} kind="publisher" className="font-medium">{r.p.name}</PartnerLink> },
    { key: "status", header: "Status", sort: (r) => r.p.status, cell: (r) => <Pill tone={r.p.status === "Active" ? "success" : r.p.status === "Paused" ? "danger" : "warning"}>{r.p.status}</Pill> },
    { key: "tier", header: "Tier", sort: (r) => r.p.tier, cell: (r) => r.p.tier },
    { key: "manager", header: "Manager", sort: (r) => staffName(r.p.managerId), cell: (r) => <span className="text-muted-foreground">{staffName(r.p.managerId)}</span> },
    { key: "networks", header: "Networks", cell: (r) => <span className="text-muted-foreground">{r.p.networks.map((n) => NETWORKS[n.network].name).join(", ")}</span> },
    { key: "terms", header: "Payment terms", cell: (r) => (<span className="inline-flex flex-wrap items-center gap-1">{r.p.terms ? termsLabel(r.p.terms) : <NeedsTerms />}{r.p.complianceHold ? <Pill tone="danger">Hold</Pill> : null}</span>) },
    { key: "rev", header: "Revenue / 30d", align: "right", sort: (r) => r.stats.revenue, cell: (r) => fmtMoney(r.stats.revenue) },
    { key: "pay", header: "Payout / 30d", align: "right", sort: (r) => r.stats.payout, cell: (r) => fmtMoney(r.stats.payout) },
    { key: "profit", header: "Profit / 30d", align: "right", sort: (r) => r.stats.profit, cell: (r) => fmtMoney(r.stats.profit) },
    { key: "out", header: "Payable", align: "right", sort: (r) => r.out.balance, cell: (r) => fmtMoney(r.out.balance, r.out.currency) },
  ];
  return (
    <div>
      <PageHeader title="Publishers" subtitle="One profile per publisher. Accounting reads payment terms from the same record." />
      <Panel bodyClassName="p-0">
        <div className="grid grid-cols-2 gap-2 border-b border-border p-3 md:grid-cols-[minmax(0,320px)_160px_160px]">
          <div className="relative col-span-2 md:col-span-1">
            <Search className="pointer-events-none absolute left-2 top-2 size-3.5 text-muted-foreground" strokeWidth={1.5} />
            <input aria-label="Search publishers" placeholder="Search publishers" className={`${inputCls} pl-7`} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Pick label="Status" value={status} onChange={setStatus} options={[{ value: "all", label: "All statuses" }, ...["Active", "Paused", "Pending"].map((s) => ({ value: s, label: s }))]} />
          <Pick label="Tier" value={tier} onChange={setTier} options={[{ value: "all", label: "All tiers" }, ...["Platinum", "Gold", "Silver", "Bronze"].map((s) => ({ value: s, label: s }))]} />
        </div>
        <DataTable columns={cols} rows={filtered} rowKey={(r) => r.p.id} rowLabel={(r) => `Open ${r.p.name}`} onRowClick={(r) => void navigate({ to: "/publishers/$id", params: { id: r.p.id } })} />
      </Panel>
    </div>
  );
}

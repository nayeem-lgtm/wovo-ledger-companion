import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Download, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { PartnerLink } from "@/components/wovo/docs";
import { NeedsTerms } from "@/components/wovo/terms";
import { DataTable, PageHeader, Panel, Pick, Pill, Segmented, downloadCsv, inputCls, labelCls, type Column } from "@/components/wovo/ui";
import { BUYER_STAGES, NETWORKS, STAFF, staffName } from "@/lib/acct/data";
import { fmtMoney } from "@/lib/acct/dates";
import { outstanding, partnerStats, termsLabel } from "@/lib/acct/engine";
import { pageHead } from "@/lib/acct/head";
import { useDemo } from "@/lib/acct/store";

export const Route = createFileRoute("/buyers/")({
  head: () => pageHead("All Buyers", "Buyer directory with stage, owner and payment terms, on fictional demo data."),
  component: Buyers,
});

const WINDOWS = [{ value: "7", label: "7d" }, { value: "30", label: "30d" }, { value: "90", label: "90d" }];

function Buyers() {
  const { state } = useDemo();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [billing, setBilling] = useState("all");
  const [stage, setStage] = useState("all");
  const [owner, setOwner] = useState("all");
  const [days, setDays] = useState("30");
  const rows = useMemo(() => state.buyers.map((b) => ({ b, stats: partnerStats(state, b, Number(days)), out: outstanding(state, b.id) })), [state, days]);
  const filtered = rows.filter(
    (r) =>
      (billing === "all" || r.b.billingType === billing) &&
      (stage === "all" || (stage === "live" ? r.b.stage >= 4 : r.b.stage < 4)) &&
      (owner === "all" || r.b.ownerId === owner) &&
      (!q || `${r.b.name} ${r.b.id} ${r.b.contact.name}`.toLowerCase().includes(q.toLowerCase())),
  );
  type Row = (typeof rows)[number];
  const w = `${days}d`;
  const cols: Column<Row>[] = [
    {
      key: "name",
      header: "Buyer",
      sort: (r) => r.b.name,
      cell: (r) => (
        <div className="min-w-0">
          <PartnerLink id={r.b.id} kind="buyer" className="whitespace-nowrap font-medium">{r.b.name}</PartnerLink>
          <div className="whitespace-nowrap font-mono text-[11px] text-muted-foreground">{r.b.id.toUpperCase()} · {r.b.contact.name}</div>
        </div>
      ),
    },
    { key: "stage", header: "Stage", sort: (r) => r.b.stage, cell: (r) => <Pill tone={r.b.stage >= 4 ? "success" : "info"}>{BUYER_STAGES[r.b.stage] ?? "—"}</Pill> },
    { key: "vertical", header: "Vertical", sort: (r) => r.b.vertical, cell: (r) => <span className="whitespace-nowrap">{r.b.vertical}</span> },
    { key: "owner", header: "Owner", sort: (r) => staffName(r.b.ownerId), cell: (r) => <span className="whitespace-nowrap text-muted-foreground">{staffName(r.b.ownerId)}</span> },
    { key: "billing", header: "Billing", sort: (r) => r.b.billingType, cell: (r) => <Pill tone={r.b.billingType === "prepaid" ? "info" : "neutral"}>{r.b.billingType === "prepaid" ? "Prepaid" : "Postpaid"}</Pill> },
    { key: "terms", header: "Payment terms", cell: (r) => <span className="whitespace-nowrap">{r.b.terms ? termsLabel(r.b.terms) : <NeedsTerms />}</span> },
    { key: "rev", header: `Revenue / ${w}`, align: "right", sort: (r) => r.stats.revenue, cell: (r) => fmtMoney(r.stats.revenue) },
    { key: "out", header: "Outstanding", align: "right", sort: (r) => r.out.balance, cell: (r) => fmtMoney(r.out.balance, r.out.currency) },
    { key: "over", header: "Overdue", align: "right", sort: (r) => r.out.overdue, cell: (r) => <span className={r.out.overdue > 0 ? "text-destructive" : ""}>{fmtMoney(r.out.overdue, r.out.currency)}</span> },
  ];
  const exportCsv = () =>
    downloadCsv("wovo-demo-buyers.csv", [
      ["Buyer", "ID", "Stage", "Vertical", "Owner", "Billing", "Networks", "Payment terms", `Revenue ${w}`, "Outstanding", "Overdue"],
      ...filtered.map((r) => [r.b.name, r.b.id, BUYER_STAGES[r.b.stage] ?? "", r.b.vertical, staffName(r.b.ownerId), r.b.billingType, r.b.networks.map((n) => NETWORKS[n.network].name).join(" / "), r.b.terms ? termsLabel(r.b.terms) : "Needs terms", r.stats.revenue, r.out.balance, r.out.overdue]),
    ]);
  return (
    <div>
      <PageHeader
        eyebrow="Advertiser"
        title="All Buyers"
        subtitle={`${filtered.length} of ${rows.length} buyers match · fictional demo records`}
        actions={
          <Button size="sm" variant="outline" className="border-border bg-transparent" onClick={exportCsv}>
            <Download strokeWidth={1.5} /> Export
          </Button>
        }
      />
      <div className="mb-4 space-y-4 rounded-lg border border-border bg-card p-4">
        <div className="relative w-full md:w-[55%]">
          <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" strokeWidth={1.5} />
          <input aria-label="Search buyers" placeholder="Search by name, ID or contact" className={`${inputCls} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <div><div className={`${labelCls} mb-1.5`}>Window</div><Segmented label="Stats window" value={days} onChange={setDays} options={WINDOWS} /></div>
          <div><div className={`${labelCls} mb-1.5`}>Stage</div><Segmented label="Stage" value={stage} onChange={setStage} options={[{ value: "all", label: "All" }, { value: "live", label: "Live" }, { value: "onboarding", label: "Onboarding" }]} /></div>
          <div><div className={`${labelCls} mb-1.5`}>Billing</div><Segmented label="Billing type" value={billing} onChange={setBilling} options={[{ value: "all", label: "All" }, { value: "postpaid", label: "Postpaid" }, { value: "prepaid", label: "Prepaid" }]} /></div>
          <div className="w-48"><div className={`${labelCls} mb-1.5`}>Owner</div><Pick label="Owner" value={owner} onChange={setOwner} options={[{ value: "all", label: "All owners" }, ...STAFF.filter((s) => s.team === "buyer").map((s) => ({ value: s.id, label: s.name }))]} /></div>
        </div>
      </div>
      <Panel bodyClassName="p-0">
        <DataTable columns={cols} rows={filtered} rowKey={(r) => r.b.id} rowLabel={(r) => `Open ${r.b.name}`} onRowClick={(r) => void navigate({ to: "/buyers/$id", params: { id: r.b.id } })} />
      </Panel>
    </div>
  );
}

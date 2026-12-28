import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { PartnerLink } from "@/components/wovo/docs";
import { NeedsTerms } from "@/components/wovo/terms";
import { DataTable, PageHeader, Panel, Pick, Pill, inputCls, type Column } from "@/components/wovo/ui";
import { BUYER_STAGES, NETWORKS, staffName } from "@/lib/acct/data";
import { fmtMoney } from "@/lib/acct/dates";
import { outstanding, partnerStats, termsLabel } from "@/lib/acct/engine";
import { pageHead } from "@/lib/acct/head";
import { useDemo } from "@/lib/acct/store";

export const Route = createFileRoute("/buyers/")({
  head: () => pageHead("All Buyers", "Buyer directory with stage, owner and payment terms, on fictional demo data."),
  component: Buyers,
});

function Buyers() {
  const { state } = useDemo();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [billing, setBilling] = useState("all");
  const rows = useMemo(() => state.buyers.map((b) => ({ b, stats: partnerStats(state, b, 30), out: outstanding(state, b.id) })), [state]);
  const filtered = rows.filter((r) => (billing === "all" || r.b.billingType === billing) && (!q || r.b.name.toLowerCase().includes(q.toLowerCase())));
  type Row = (typeof rows)[number];
  const cols: Column<Row>[] = [
    { key: "name", header: "Buyer", sort: (r) => r.b.name, cell: (r) => <PartnerLink id={r.b.id} kind="buyer" className="font-medium">{r.b.name}</PartnerLink> },
    { key: "stage", header: "Stage", sort: (r) => r.b.stage, cell: (r) => <Pill tone={r.b.stage >= 4 ? "success" : "info"}>{BUYER_STAGES[r.b.stage] ?? "—"}</Pill> },
    { key: "vertical", header: "Vertical", sort: (r) => r.b.vertical, cell: (r) => r.b.vertical },
    { key: "owner", header: "Owner", sort: (r) => staffName(r.b.ownerId), cell: (r) => <span className="text-muted-foreground">{staffName(r.b.ownerId)}</span> },
    { key: "billing", header: "Billing", sort: (r) => r.b.billingType, cell: (r) => <Pill tone={r.b.billingType === "prepaid" ? "info" : "neutral"}>{r.b.billingType === "prepaid" ? "Prepaid" : "Postpaid"}</Pill> },
    { key: "networks", header: "Networks", cell: (r) => <span className="text-muted-foreground">{r.b.networks.map((n) => NETWORKS[n.network].name).join(", ")}</span> },
    { key: "terms", header: "Payment terms", cell: (r) => (r.b.terms ? termsLabel(r.b.terms) : <NeedsTerms />) },
    { key: "rev", header: "Revenue / 30d", align: "right", sort: (r) => r.stats.revenue, cell: (r) => fmtMoney(r.stats.revenue) },
    { key: "out", header: "Outstanding", align: "right", sort: (r) => r.out.balance, cell: (r) => fmtMoney(r.out.balance, r.out.currency) },
    { key: "over", header: "Overdue", align: "right", sort: (r) => r.out.overdue, cell: (r) => <span className={r.out.overdue > 0 ? "text-destructive" : ""}>{fmtMoney(r.out.overdue, r.out.currency)}</span> },
  ];
  return (
    <div>
      <PageHeader title="All Buyers" subtitle="One profile per buyer. Accounting reads payment terms from the same record." />
      <Panel bodyClassName="p-0">
        <div className="grid grid-cols-2 gap-2 border-b border-border p-3 md:grid-cols-[minmax(0,320px)_160px]">
          <div className="relative col-span-2 md:col-span-1">
            <Search className="pointer-events-none absolute left-2 top-2 size-3.5 text-muted-foreground" strokeWidth={1.5} />
            <input aria-label="Search buyers" placeholder="Search buyers" className={`${inputCls} pl-7`} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Pick label="Billing type" value={billing} onChange={setBilling} options={[{ value: "all", label: "Prepaid and postpaid" }, { value: "postpaid", label: "Postpaid" }, { value: "prepaid", label: "Prepaid" }]} />
        </div>
        <DataTable columns={cols} rows={filtered} rowKey={(r) => r.b.id} rowLabel={(r) => `Open ${r.b.name}`} onRowClick={(r) => void navigate({ to: "/buyers/$id", params: { id: r.b.id } })} />
      </Panel>
    </div>
  );
}

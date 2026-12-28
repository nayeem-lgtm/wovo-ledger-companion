import { CalendarClock, ChevronRight, CircleCheck, ClipboardCheck, FileText, ListChecks, Plus, Receipt, Search, TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { CYCLE_LABEL, NETWORKS, NETWORK_IDS, STAFF, staffName } from "@/lib/acct/data";
import { addDays, fmtDate, fmtMoney, fmtRange, fmtShort } from "@/lib/acct/dates";
import { currentCycle, docView, findPartner, outstanding, partnersFor, previewRows, toBase, type DocView } from "@/lib/acct/engine";
import type { PageSearch } from "@/lib/acct/search";
import { useDemo } from "@/lib/acct/store";
import type { Doc, Partner, PreviewRow, Side } from "@/lib/acct/types";

import { BillingPreviewDialog, PreviewStatus, RunPreviewButton } from "./billing-preview";
import { DocDrawer, DocEditorDialog, DocLink, PartnerLink } from "./docs";
import { NeedsTerms } from "./terms";
import { DataTable, DocStatus, Kpi, PageHeader, Panel, Pick, Pill, TabBar, inputCls, type Column } from "./ui";

const managerOf = (p: Partner | undefined) => (p ? (p.kind === "publisher" ? p.managerId : p.ownerId) : "");

interface DocRow {
  doc: Doc;
  view: DocView;
  partner: Partner | undefined;
}

export function LedgerPage({ side, search, setSearch }: { side: Side; search: PageSearch; setSearch: (patch: PageSearch) => void }) {
  const { state, can } = useDemo();
  const ar = side === "AR";
  const tab = search.tab === "docs" || search.tab === "partners" ? search.tab : "schedule";
  const [manager, setManager] = useState("all");
  const [partnerId, setPartnerId] = useState("all");
  const [network, setNetwork] = useState("all");
  const [cycle, setCycle] = useState("all");
  const [currency, setCurrency] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [editor, setEditor] = useState(false);
  const [preview, setPreview] = useState(false);
  const q = (search.q ?? "").toLowerCase();
  const status = search.status ?? "all";

  const partners = partnersFor(state, side);
  const partnerOk = (p: Partner | undefined) =>
    Boolean(p) &&
    (manager === "all" || managerOf(p) === manager) &&
    (partnerId === "all" || p?.id === partnerId) &&
    (network === "all" || Boolean(p?.networks.some((n) => n.network === network))) &&
    (cycle === "all" || (cycle === "none" ? !p?.terms : p?.terms?.cycle === cycle));

  const docRows = useMemo<DocRow[]>(
    () => state.docs.filter((d) => d.side === side).map((doc) => ({ doc, view: docView(state, doc), partner: findPartner(state, doc.partnerId) })),
    [state, side],
  );
  const filteredDocs = docRows.filter(
    (r) =>
      partnerOk(r.partner) &&
      (currency === "all" || r.doc.currency === currency) &&
      (status === "all" || (status === "overdue" ? r.view.overdue : r.view.key === status)) &&
      (!from || r.doc.dueDate >= from) &&
      (!to || r.doc.dueDate <= to) &&
      (!q || r.doc.number.toLowerCase().includes(q) || (r.partner?.name ?? "").toLowerCase().includes(q)),
  );

  const schedule = useMemo(() => previewRows(state).filter((r) => r.side === side), [state, side]);
  const filteredSchedule = schedule
    .filter((r) => {
      const p = findPartner(state, r.partnerId);
      return (
        partnerOk(p) &&
        (currency === "all" || r.currency === currency) &&
        (status === "all" || r.status === status) &&
        (!from || (r.due ?? "") >= from) &&
        (!to || (r.due ?? "9999") <= to) &&
        (!q || r.partnerName.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => ((a.start ?? "9999") < (b.start ?? "9999") ? 1 : -1));

  const filteredPartners = partners.filter((p) => partnerOk(p) && (currency === "all" || (p.terms?.currency ?? "USD") === currency) && (!q || p.name.toLowerCase().includes(q)));

  const kpi = useMemo(() => {
    let pending = 0;
    let pendingN = 0;
    let open = 0;
    let soon = 0;
    let overdue = 0;
    let paid = 0;
    const soonLimit = addDays(state.asOf, 7);
    const paidFrom = addDays(state.asOf, -30);
    for (const r of docRows) {
      const base = (n: number) => toBase(state, n, r.doc.currency);
      if (r.doc.status === "draft" || r.doc.status === "pending_review") {
        pending += base(r.doc.total);
        pendingN++;
      }
      if (r.doc.status === "issued") {
        open += base(r.view.balance);
        if (r.view.overdue) overdue += base(r.view.balance);
        else if (r.view.balance > 0 && r.doc.dueDate <= soonLimit) soon += base(r.view.balance);
        for (const p of r.doc.payments) if (p.date >= paidFrom && p.date <= state.asOf) paid += base(p.amount);
      }
    }
    const held = schedule.filter((r) => r.status === "skipped" && r.reasonCode === "hold").reduce((s, r) => s + toBase(state, r.net, r.currency), 0);
    return { pending, pendingN, open, soon, overdue, paid, held };
  }, [docRows, schedule, state]);

  const statusOptions =
    tab === "schedule"
      ? [{ value: "all", label: "All statuses" }, { value: "ready", label: "Ready" }, { value: "open", label: "Open period" }, { value: "generated", label: "Generated" }, { value: "skipped", label: "Skipped" }]
      : [{ value: "all", label: "All statuses" }, { value: "draft", label: "Draft" }, { value: "pending_review", label: "Pending review" }, { value: "issued", label: ar ? "Issued" : "Approved" }, { value: "partial", label: "Partially paid" }, { value: "paid", label: "Paid" }, { value: "overdue", label: "Overdue" }, { value: "void", label: "Void" }];

  const money = (n: number, c: string) => fmtMoney(n, c);
  const partnerCell = (p: Partner | undefined, fallback: string) =>
    p ? (
      <div>
        <PartnerLink id={p.id} kind={p.kind} className="whitespace-nowrap font-medium">{p.name}</PartnerLink>
        <div className="whitespace-nowrap text-xs text-muted-foreground">{staffName(managerOf(p))}</div>
      </div>
    ) : (
      fallback
    );
  const dueCell = (due: string | null, sub: string) => (
    <div className="whitespace-nowrap">
      <div className="tabular-nums">{fmtDate(due)}</div>
      <div className="text-xs text-muted-foreground">{sub}</div>
    </div>
  );

  const docColumns: Column<DocRow>[] = ar
    ? [
        { key: "partner", header: "Buyer", sort: (r) => r.partner?.name ?? "", cell: (r) => partnerCell(r.partner, r.doc.partnerId) },
        { key: "period", header: "Period", sort: (r) => r.doc.periodStart ?? "", cell: (r) => <span className="whitespace-nowrap tabular-nums">{fmtRange(r.doc.periodStart, r.doc.periodEnd)}</span> },
        { key: "source", header: "Source revenue", align: "right", sort: (r) => r.doc.sourceAmount, cell: (r) => money(r.doc.sourceAmount, r.doc.currency) },
        { key: "adj", header: "Discounts / credits", align: "right", sort: (r) => r.doc.adjustments - r.doc.discount + r.view.memoNet, cell: (r) => money(r.doc.adjustments - r.doc.discount + r.view.memoNet, r.doc.currency) },
        { key: "total", header: "Total", align: "right", sort: (r) => r.doc.total, cell: (r) => <span className="font-medium">{money(r.doc.total, r.doc.currency)}</span> },
        { key: "number", header: "Invoice · date", sort: (r) => r.doc.issueDate + r.doc.number, cell: (r) => <div className="whitespace-nowrap"><div className="font-medium">{r.doc.number}</div><div className="text-xs text-muted-foreground">{fmtDate(r.doc.issueDate)}</div></div> },
        { key: "due", header: "Due · terms", sort: (r) => r.doc.dueDate, cell: (r) => dueCell(r.doc.dueDate, r.doc.termsLabel) },
        { key: "status", header: "Status", sort: (r) => r.view.label, cell: (r) => <DocStatus view={r.view} /> },
        { key: "balance", header: "Balance due", align: "right", sort: (r) => r.view.balance, cell: (r) => money(r.view.balance, r.doc.currency) },
        { key: "act", header: "", cell: () => <ChevronRight className="size-3.5 text-muted-foreground" strokeWidth={1.5} /> },
      ]
    : [
        { key: "number", header: "Bill / payout", sort: (r) => r.doc.number, cell: (r) => <span className="font-medium">{r.doc.number}</span> },
        { key: "partner", header: "Publisher", sort: (r) => r.partner?.name ?? "", cell: (r) => partnerCell(r.partner, r.doc.partnerId) },
        { key: "period", header: "Period", sort: (r) => r.doc.periodStart ?? "", cell: (r) => <span className="whitespace-nowrap tabular-nums">{fmtRange(r.doc.periodStart, r.doc.periodEnd)}</span> },
        { key: "source", header: "Source payout", align: "right", sort: (r) => r.doc.sourceAmount, cell: (r) => money(r.doc.sourceAmount, r.doc.currency) },
        { key: "adj", header: "Adjustments", align: "right", sort: (r) => r.doc.adjustments + r.view.memoNet, cell: (r) => money(r.doc.adjustments + r.view.memoNet, r.doc.currency) },
        { key: "total", header: "Payable", align: "right", sort: (r) => r.doc.total, cell: (r) => <span className="font-medium">{money(r.doc.total, r.doc.currency)}</span> },
        { key: "due", header: "Due · term", sort: (r) => r.doc.dueDate, cell: (r) => dueCell(r.doc.dueDate, r.doc.termsLabel) },
        { key: "status", header: "Status", sort: (r) => r.view.label, cell: (r) => <DocStatus view={r.view} /> },
        { key: "balance", header: "Balance", align: "right", sort: (r) => r.view.balance, cell: (r) => money(r.view.balance, r.doc.currency) },
        { key: "act", header: "", cell: () => <ChevronRight className="size-3.5 text-muted-foreground" strokeWidth={1.5} /> },
      ];

  const scheduleColumns: Column<PreviewRow>[] = [
    { key: "partner", header: ar ? "Buyer" : "Publisher", sort: (r) => r.partnerName, cell: (r) => partnerCell(findPartner(state, r.partnerId), r.partnerName) },
    { key: "period", header: "Period", sort: (r) => r.start ?? "", cell: (r) => <span className="whitespace-nowrap tabular-nums">{fmtRange(r.start, r.end)}</span> },
    { key: "source", header: ar ? "Source revenue" : "Source payout", align: "right", sort: (r) => r.gross, cell: (r) => money(r.gross, r.currency) },
    { key: "adj", header: "Adjustments", align: "right", sort: (r) => r.adjustments, cell: (r) => money(r.adjustments, r.currency) },
    { key: "held", header: "Held", align: "right", sort: (r) => r.held, cell: (r) => <span className={r.held > 0 ? "text-warning" : ""}>{money(r.held, r.currency)}</span> },
    { key: "net", header: ar ? "Invoice total" : "Payable", align: "right", sort: (r) => r.total, cell: (r) => <span className="font-medium">{money(r.total, r.currency)}</span> },
    { key: "due", header: "Due · term", sort: (r) => r.due ?? "", cell: (r) => (r.terms ? dueCell(r.due, `${r.termsLabel} · issue ${fmtShort(r.issue)}`) : <NeedsTerms />) },
    { key: "status", header: "Status", sort: (r) => r.status, cell: (r) => (<div><PreviewStatus row={r} />{r.reason ? <div className="mt-0.5 max-w-[150px] text-xs text-muted-foreground">{r.reason}</div> : null}</div>) },
    {
      key: "act",
      header: "",
      cell: (r) =>
        r.docId ? (
          <DocLink doc={{ id: r.docId, side }} className="text-primary">{state.docs.find((d) => d.id === r.docId)?.number ?? "View"}</DocLink>
        ) : r.status === "ready" ? (
          <Button size="xs" variant="outline" className="border-border bg-transparent" onClick={() => setPreview(true)}>Generate</Button>
        ) : null,
    },
  ];

  const partnerColumns: Column<Partner>[] = [
    { key: "name", header: ar ? "Buyer" : "Publisher", sort: (p) => p.name, cell: (p) => partnerCell(p, p.name) },
    { key: "terms", header: "Payment terms", cell: (p) => (p.terms ? `${CYCLE_LABEL[p.terms.cycle]} · Net ${p.terms.netDays}` : <NeedsTerms />) },
    { key: "flags", header: "Flags", cell: (p) => (<span className="inline-flex flex-wrap gap-1">{p.kind === "publisher" && p.complianceHold ? <Pill tone="danger">Hold</Pill> : null}{p.kind === "buyer" && p.billingType === "prepaid" ? <Pill tone="info">Prepaid</Pill> : null}{p.networks.some((n) => !n.mapped) ? <Pill tone="warning">Unmapped ID</Pill> : null}</span>) },
    { key: "close", header: "Next close", cell: (p) => <span className="tabular-nums">{fmtDate(currentCycle(state, p)?.period.close)}</span> },
    { key: "accrued", header: "Accrued this cycle", align: "right", cell: (p) => { const c = currentCycle(state, p); return c ? money(c.rollup.net, c.period.terms.currency) : "—"; } },
    { key: "out", header: "Outstanding", align: "right", sort: (p) => outstanding(state, p.id).balance, cell: (p) => { const o = outstanding(state, p.id); return money(o.balance, o.currency); } },
    { key: "over", header: "Overdue", align: "right", sort: (p) => outstanding(state, p.id).overdue, cell: (p) => { const o = outstanding(state, p.id); return <span className={o.overdue > 0 ? "text-destructive" : ""}>{money(o.overdue, o.currency)}</span>; } },
    { key: "act", header: "", cell: (p) => <PartnerLink id={p.id} kind={p.kind} className="text-primary">Open profile</PartnerLink> },
  ];

  return (
    <div>
      <PageHeader
        title={ar ? "Buyer / Receivables" : "Publisher / Payables"}
        subtitle={ar ? "Invoices from gross billable approved revenue. Nothing is sent to buyers in this demo." : "Payouts and bills from approved publisher payout. No transfer is made in this demo."}
        actions={
          <>
            <Button size="sm" variant="outline" className="border-border bg-transparent" disabled={!can.edit} title={can.edit ? undefined : can.reason} onClick={() => setEditor(true)}>
              <Plus strokeWidth={1.5} /> {ar ? "New invoice" : "New bill"}
            </Button>
            <RunPreviewButton side={side} />
          </>
        }
      />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Kpi icon={ClipboardCheck} label={ar ? "Draft / pending review" : "Pending payouts"} value={fmtMoney(kpi.pending)} sub={`${kpi.pendingN} document(s) awaiting review`} {...(kpi.pendingN ? { tone: "warning" as const } : {})} />
        <Kpi icon={ar ? FileText : Receipt} label={ar ? "Issued · outstanding" : "Approved · unpaid"} value={fmtMoney(kpi.open)} sub="Open balance, USD equivalent" />
        <Kpi icon={CalendarClock} label="Due soon" value={fmtMoney(kpi.soon)} sub="Due in the next 7 days" />
        <Kpi icon={TriangleAlert} label={ar ? "Overdue" : "Overdue / held"} value={fmtMoney(kpi.overdue)} sub={ar ? "Balance past its due date" : `${fmtMoney(kpi.held)} skipped on compliance hold`} {...(kpi.overdue > 0 ? { tone: "danger" as const } : {})} />
        <Kpi icon={CircleCheck} label={ar ? "Collected · 30d" : "Paid · 30d"} value={fmtMoney(kpi.paid)} sub="Simulated payments" tone="success" />
        <Kpi icon={ListChecks} label="Ready to generate" value={String(schedule.filter((r) => r.status === "ready").length)} sub="Closed periods without a draft" />
      </div>

      <div className="mb-4 space-y-4 rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabBar
            value={tab}
            onChange={(v) => setSearch({ tab: v, status: undefined })}
            tabs={[
              { value: "schedule", label: ar ? "Invoice queue" : "Payout schedule", count: schedule.filter((r) => r.status === "ready").length },
              { value: "docs", label: ar ? "Invoices" : "Bills", count: docRows.length },
              { value: "partners", label: ar ? "Buyers" : "Publishers", count: partners.length },
            ]}
          />
          <div className="relative w-full md:w-[45%]">
            <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" strokeWidth={1.5} />
            <input aria-label="Search" placeholder={`Search ${ar ? "buyer or invoice" : "publisher or bill"}`} className={`${inputCls} pl-9`} value={search.q ?? ""} onChange={(e) => setSearch({ q: e.target.value || undefined })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Pick label="Status" value={statusOptions.some((o) => o.value === status) ? status : "all"} onChange={(v) => setSearch({ status: v === "all" ? undefined : v })} options={statusOptions} />
          <Pick label={ar ? "Owner" : "Manager"} value={manager} onChange={setManager} options={[{ value: "all", label: ar ? "All owners" : "All managers" }, ...STAFF.filter((s) => s.team === (ar ? "buyer" : "affiliate")).map((s) => ({ value: s.id, label: s.name }))]} />
          <Pick label="Partner" value={partnerId} onChange={setPartnerId} options={[{ value: "all", label: ar ? "All buyers" : "All publishers" }, ...partners.map((p) => ({ value: p.id, label: p.name }))]} />
          <Pick label="Network" value={network} onChange={setNetwork} options={[{ value: "all", label: "All networks" }, ...NETWORK_IDS.map((n) => ({ value: n, label: NETWORKS[n].name }))]} />
          <Pick label="Terms" value={cycle} onChange={setCycle} options={[{ value: "all", label: "All terms" }, ...Object.entries(CYCLE_LABEL).map(([v, l]) => ({ value: v, label: l })), { value: "none", label: "Needs terms" }]} />
          <Pick label="Currency" value={currency} onChange={setCurrency} options={[{ value: "all", label: "All currencies" }, ...(state.settings.lists["currencies"] ?? []).map((c) => ({ value: c["code"] ?? "", label: c["code"] ?? "" }))]} />
          <input type="date" aria-label="Due from" title="Due from" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} />
          <input type="date" aria-label="Due to" title="Due to" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>
      <Panel bodyClassName="p-0">
        {tab === "schedule" ? <DataTable columns={scheduleColumns} rows={filteredSchedule} rowKey={(r) => r.key} /> : null}
        {tab === "docs" ? (
          <DataTable columns={docColumns} rows={filteredDocs} rowKey={(r) => r.doc.id} rowLabel={(r) => `Open ${r.doc.number}`} onRowClick={(r) => setSearch({ doc: r.doc.id })} initialSort={{ key: "due", dir: "desc" }} />
        ) : null}
        {tab === "partners" ? <DataTable columns={partnerColumns} rows={filteredPartners} rowKey={(p) => p.id} /> : null}
      </Panel>

      {search.doc ? <DocDrawer docId={search.doc} onClose={() => setSearch({ doc: undefined })} /> : null}
      {editor ? <DocEditorDialog side={side} onClose={() => setEditor(false)} onCreated={(id) => { setEditor(false); setSearch({ tab: "docs", doc: id }); }} /> : null}
      {preview ? <BillingPreviewDialog side={side} onClose={() => setPreview(false)} /> : null}
    </div>
  );
}

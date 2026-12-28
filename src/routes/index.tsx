import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, CircleDollarSign, ClipboardCheck, FileText, HandCoins, Receipt, TrendingUp, TriangleAlert } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { RunPreviewButton } from "@/components/wovo/billing-preview";
import { DocLink, PartnerLink } from "@/components/wovo/docs";
import { DocStatus, Empty, Help, Kpi, PageHeader, Panel, Pick, Pill, labelCls } from "@/components/wovo/ui";
import { campaignById } from "@/lib/acct/data";
import { addDays, endOfMonth, fmtDate, fmtMoney, fmtShort, minDate, startOfMonth } from "@/lib/acct/dates";
import { BUCKETS, agingItems, cashflow, docView, eventIndex, findPartner, fxRate, previewRows, toBase, type Bucket, type DocView } from "@/lib/acct/engine";
import { exceptions } from "@/lib/acct/exceptions";
import { pageHead } from "@/lib/acct/head";
import { useDemo } from "@/lib/acct/store";
import type { Doc, Side } from "@/lib/acct/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => pageHead("Accounting overview", "Revenue, publisher costs, receivables and payables at a glance, on fictional demo data."),
  component: Overview,
});

const whole = (n: number, cur = "USD") => fmtMoney(Math.round(n), cur).replace(/\.00$/, "");

function Stat({ label, value, tone }: { label: string; value: string; tone?: "danger" | "warning" }) {
  return (
    <div className="min-w-0 rounded-md border border-border bg-background px-3 py-2.5">
      <div className={labelCls}>{label}</div>
      <div className={cn("mt-1 truncate font-mono text-base font-semibold", tone === "danger" && "text-destructive", tone === "warning" && "text-warning")}>{value}</div>
    </div>
  );
}

function DocList({ title, rows, empty }: { title: string; rows: { doc: Doc; view: DocView }[]; empty: string }) {
  const { state } = useDemo();
  return (
    <div>
      <div className={`${labelCls} mb-1`}>{title}</div>
      {rows.length === 0 ? <p className="py-2 text-sm text-muted-foreground">{empty}</p> : null}
      <ul>
        {rows.map(({ doc, view }) => (
          <li key={doc.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border py-2.5 text-sm last:border-0">
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5">
                <DocLink doc={doc} className="shrink-0">{doc.number}</DocLink>
                <span className="truncate text-muted-foreground">{findPartner(state, doc.partnerId)?.name}</span>
              </div>
              <div className="text-xs text-muted-foreground">Due {fmtDate(doc.dueDate)}</div>
            </div>
            <div className="min-w-0 text-right">
              <div className="tabular-nums">{fmtMoney(doc.status === "issued" ? view.balance : doc.total, doc.currency)}</div>
              <div className="flex justify-end"><DocStatus view={view} /></div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Overview() {
  const { state } = useDemo();
  const [range, setRange] = useState("month");
  const [cur, setCur] = useState("all");
  const [entity, setEntity] = useState("all");

  const months = useMemo(() => {
    const out: { value: string; label: string; from: string; to: string }[] = [];
    for (let m = "2026-12-01"; m <= state.asOf; m = addDays(endOfMonth(m), 1)) {
      out.push({ value: m, label: new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}T00:00:00Z`)), from: m, to: minDate(endOfMonth(m), state.asOf) });
    }
    return out.reverse();
  }, [state.asOf]);
  const win =
    range === "month"
      ? { from: startOfMonth(state.asOf), to: state.asOf }
      : range === "last30"
        ? { from: addDays(state.asOf, -29), to: state.asOf }
        : (months.find((m) => m.value === range) ?? { from: startOfMonth(state.asOf), to: state.asOf });

  const data = useMemo(() => {
    const docOk = (d: Doc) => (entity === "all" || d.entityId === entity) && (cur === "all" || d.currency === cur);
    const amt = (n: number, c: string) => (cur === "all" ? toBase(state, n, c) : n);
    const fx = cur === "all" ? 1 : fxRate(state, cur);
    let revenue = 0;
    let cost = 0;
    for (const e of eventIndex(state).all) {
      if (e.status !== "approved" || e.date < win.from || e.date > win.to) continue;
      const buyer = state.buyers.find((b) => b.id === campaignById(e.campaignId)?.buyerId);
      const pub = state.publishers.find((p) => p.id === e.publisherId);
      if (buyer && (entity === "all" || buyer.entityId === entity) && (cur === "all" || (buyer.terms?.currency ?? "USD") === cur)) revenue += e.revenue * fx;
      if (pub && (entity === "all" || pub.entityId === entity) && (cur === "all" || (pub.terms?.currency ?? "USD") === cur)) cost += e.payout * fx;
    }
    const docs = state.docs.filter(docOk).map((doc) => ({ doc, view: docView(state, doc) }));
    const side = (s: Side) => docs.filter((r) => r.doc.side === s);
    const week = addDays(state.asOf, 7);
    const sum = (rows: typeof docs, f: (r: (typeof docs)[number]) => number) => rows.reduce((t, r) => t + amt(f(r), r.doc.currency), 0);
    const open = (s: Side) => side(s).filter((r) => r.doc.status === "issued" && r.view.balance > 0.004);
    const pending = docs.filter((r) => r.doc.status === "draft" || r.doc.status === "pending_review");
    const held = previewRows(state).filter((r) => r.side === "AP" && (r.reasonCode === "hold" || r.held > 0) && (cur === "all" || r.currency === cur) && (entity === "all" || r.entityId === entity) && r.status !== "generated");
    const byDue = (a: (typeof docs)[number], b: (typeof docs)[number]) => (a.doc.dueDate < b.doc.dueDate ? -1 : 1);
    const recent = (s: Side) => [...side(s)].filter((r) => !r.doc.manual || true).sort((a, b) => (a.doc.snapshotAt < b.doc.snapshotAt ? 1 : -1)).slice(0, 4);
    return {
      revenue, cost,
      receivable: sum(open("AR"), (r) => r.view.balance),
      payable: sum(open("AP"), (r) => r.view.balance),
      overdueAR: sum(open("AR").filter((r) => r.view.overdue), (r) => r.view.balance),
      overdueAP: sum(open("AP").filter((r) => r.view.overdue), (r) => r.view.balance),
      pendingN: pending.length,
      pendingAmt: sum(pending, (r) => r.doc.total),
      apWeek: sum(open("AP").filter((r) => !r.view.overdue && r.doc.dueDate <= week), (r) => r.view.balance),
      arWeek: sum(open("AR").filter((r) => !r.view.overdue && r.doc.dueDate <= week), (r) => r.view.balance),
      apHeld: held.reduce((t, r) => t + amt(r.reasonCode === "hold" ? r.net : r.held, r.currency), 0),
      apDue: open("AP").sort(byDue).slice(0, 5),
      arDue: open("AR").sort(byDue).slice(0, 5),
      apRecent: recent("AP"),
      arRecent: recent("AR"),
      alerts: open("AR").filter((r) => r.view.daysPastDue > 30).sort((a, b) => b.view.daysPastDue - a.view.daysPastDue).slice(0, 3),
    };
  }, [state, cur, entity, win.from, win.to]);

  const disp = cur === "all" ? "USD" : cur;
  const flow = useMemo(() => cashflow(state), [state]);
  const aging = useMemo(() => {
    const make = (s: Side) => {
      const items = agingItems(state, s);
      return BUCKETS.map((b) => ({ bucket: b, total: items.filter((i) => i.bucket === b).reduce((t, i) => t + i.base, 0), count: items.filter((i) => i.bucket === b).length }));
    };
    return { AR: make("AR"), AP: make("AP") };
  }, [state]);
  const issues = useMemo(() => exceptions(state), [state]);

  const viewAll = (to: "/accounting/payables" | "/accounting/receivables") => (
    <Link to={to} search={{ tab: "docs" }} className="inline-flex items-center gap-1 rounded-sm text-xs text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring">
      View all <ArrowRight className="size-3" strokeWidth={1.5} />
    </Link>
  );

  const agingBlock = (side: Side, rows: { bucket: Bucket; total: number; count: number }[]): ReactNode => {
    const max = Math.max(1, ...rows.map((r) => r.total));
    return (
      <div>
        <div className={`${labelCls} mb-1`}>{side === "AR" ? "AR aging · buyers owe" : "AP aging · owed to publishers"}</div>
        <ul>
          {rows.map((r) => (
            <li key={r.bucket}>
              <Link
                to="/accounting/aging"
                search={{ tab: side === "AR" ? "ar" : "ap", bucket: r.bucket }}
                className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-2 rounded-sm px-1 py-1 text-sm hover:bg-accent/50 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
              >
                <span className="text-muted-foreground">{r.bucket === "Current" ? "Current" : `${r.bucket} d`}</span>
                <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <span className={cn("block h-full rounded-full", r.bucket === "Current" ? "bg-primary" : r.bucket === "0–30" ? "bg-warning" : "bg-destructive")} style={{ width: `${(r.total / max) * 100}%` }} />
                </span>
                <span className="tabular-nums">{whole(r.total)} <span className="text-muted-foreground">· {r.count}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <div>
      <PageHeader
        title="Overview"
        subtitle={
          <>
            Demo ledger · as of {fmtDate(state.asOf)} · {fmtShort(win.from)} – {fmtDate(win.to)} · fictional data ·{" "}
            <Link to="/module/$slug" params={{ slug: "affiliate-dashboard" }} className="rounded-sm text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring">
              Ops snapshot (Dec 28, not live)
            </Link>
          </>
        }
        actions={
          <>
            <div className="w-[150px]"><Pick label="Date range" value={range} onChange={setRange} options={[{ value: "month", label: "Month to date" }, { value: "last30", label: "Last 30 days" }, ...months.map((m) => ({ value: m.value, label: m.label }))]} /></div>
            <div className="w-[150px]"><Pick label="Currency" value={cur} onChange={setCur} options={[{ value: "all", label: "All · USD equiv." }, ...(state.settings.lists["currencies"] ?? []).map((c) => ({ value: c["code"] ?? "", label: c["code"] ?? "" }))]} /></div>
            <div className="w-[170px]"><Pick label="Entity" value={entity} onChange={setEntity} options={[{ value: "all", label: "All entities" }, ...(state.settings.lists["entities"] ?? []).map((e) => ({ value: e["id"] ?? "", label: e["name"] ?? "" }))]} /></div>
            <RunPreviewButton />
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={CircleDollarSign} label="Revenue" value={whole(data.revenue, disp)} sub="Approved buyer revenue" />
        <Kpi icon={HandCoins} label="Publisher costs" value={whole(data.cost, disp)} sub="Approved payout" />
        <Kpi icon={TrendingUp} label="Gross profit" value={whole(data.revenue - data.cost, disp)} sub={data.revenue > 0 ? `${(((data.revenue - data.cost) / data.revenue) * 100).toFixed(1)}% margin` : "No revenue in range"} tone="success" />
        <Kpi icon={ClipboardCheck} label="Pending review" value={String(data.pendingN)} sub={`${whole(data.pendingAmt, disp)} in drafts`} {...(data.pendingN ? { tone: "warning" as const } : {})} />
      </div>
      <div className="mb-6 mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Kpi icon={FileText} label="Receivable" value={whole(data.receivable, disp)} sub="Issued, unpaid" />
        <Kpi icon={Receipt} label="Payable" value={whole(data.payable, disp)} sub="Approved, unpaid" />
        <Kpi icon={TriangleAlert} label="Overdue" value={whole(data.overdueAR, disp)} sub={`AR · AP overdue ${whole(data.overdueAP, disp)}`} {...(data.overdueAR > 0 ? { tone: "danger" as const } : {})} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Publisher / Payables" subtitle="Payouts and bills owed to publishers" action={viewAll("/accounting/payables")}>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Stat label="Due this week" value={whole(data.apWeek, disp)} />
            <Stat label="Outstanding" value={whole(data.payable, disp)} />
            <Stat label="Held" value={whole(data.apHeld, disp)} {...(data.apHeld > 0 ? { tone: "warning" as const } : {})} />
          </div>
          <div className="space-y-4">
            <DocList title="Payouts due" rows={data.apDue} empty="No approved bills are waiting for payment." />
            <DocList title="Recently generated bills" rows={data.apRecent} empty="No bills generated yet." />
          </div>
        </Panel>
        <Panel title="Buyer / Receivables" subtitle="Invoices owed by buyers" action={viewAll("/accounting/receivables")}>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Stat label="Due this week" value={whole(data.arWeek, disp)} />
            <Stat label="Outstanding" value={whole(data.receivable, disp)} />
            <Stat label="Overdue" value={whole(data.overdueAR, disp)} {...(data.overdueAR > 0 ? { tone: "danger" as const } : {})} />
          </div>
          <div className="space-y-4">
            <DocList title="Due and overdue invoices" rows={data.arDue} empty="No issued invoices are open." />
            <div>
              <div className={`${labelCls} mb-1`}>Collection alerts</div>
              {data.alerts.length === 0 ? <p className="py-2 text-sm text-muted-foreground">No invoice is more than 30 days past due.</p> : null}
              <ul>
                {data.alerts.map(({ doc, view }) => (
                  <li key={doc.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2.5 text-sm last:border-0">
                    <span className="min-w-0">
                      <PartnerLink id={doc.partnerId} kind="buyer" className="font-medium">{findPartner(state, doc.partnerId)?.name}</PartnerLink>
                      <span className="text-muted-foreground"> · <DocLink doc={doc}>{doc.number}</DocLink> · {fmtMoney(view.balance, doc.currency)}</span>
                    </span>
                    <Pill tone="danger">{view.daysPastDue} days past due</Pill>
                  </li>
                ))}
              </ul>
            </div>
            <DocList title="Recently generated invoices" rows={data.arRecent} empty="No invoices generated yet." />
          </div>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel
          title="Cashflow forecast" subtitle="Expected cash by due date · USD equivalent"
          bodyClassName="p-0"
          action={
            <Help title="Cashflow forecast">
              <p>Expected cash by due date. <strong>Due</strong> is the open balance of issued invoices and approved bills. <strong>Projected</strong> adds drafts and periods that are not generated yet.</p>
              <p>Net = buyer inflow − publisher outflow. It is a planning view. No payment is scheduled.</p>
            </Help>
          }
        >
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b border-border text-[10px] font-mono uppercase tracking-[0.1em] text-muted-foreground">
                <th className="px-5 py-2 text-left font-medium">Week</th>
                <th className="px-2 py-2 text-right font-medium">AR in</th>
                <th className="px-2 py-2 text-right font-medium">AP out</th>
                <th className="px-5 py-2 text-right font-medium">Net</th>
              </tr>
            </thead>
            <tbody>
              {flow.map((w, i) => {
                const inflow = w.arDue + w.arProjected;
                const outflow = w.apDue + w.apProjected;
                return (
                  <tr key={i} className="border-b border-border/60 last:border-0 hover:bg-accent/50">
                    <td className="px-5 py-2.5">
                      <Link to="/accounting/reports" search={{ tab: "cashflow" }} className="rounded-sm hover:text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring">
                        {w.start ? `${fmtShort(w.start)} – ${fmtShort(w.end)}` : "Overdue"}
                      </Link>
                    </td>
                    <td className="px-2 py-2.5 text-right">{whole(inflow)}</td>
                    <td className="px-2 py-2.5 text-right">{whole(outflow)}</td>
                    <td className={cn("px-5 py-2.5 text-right font-medium", inflow - outflow < 0 ? "text-destructive" : "text-primary")}>{whole(inflow - outflow)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
        <Panel title="Aging" subtitle="Open balances by days past due">
          <div className="grid gap-4 sm:grid-cols-2">
            {agingBlock("AR", aging.AR)}
            {agingBlock("AP", aging.AP)}
          </div>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Recent activity" subtitle="Simulated actions in this browser" bodyClassName="p-0">
          <ul className="max-h-64 overflow-y-auto">
            {state.activity.slice(0, 10).map((a, i) => (
              <li key={i} className="border-b border-border px-5 py-3 text-sm last:border-0">
                <span className="text-xs text-muted-foreground">{a.at} · {a.by}</span>
                <br />
                {a.text}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Exceptions" subtitle="Items that need a decision" action={<Pill dot={false}>{issues.length} open</Pill>} bodyClassName="p-0">
          {issues.length === 0 ? <Empty>Nothing needs attention.</Empty> : null}
          <ul className="max-h-64 overflow-y-auto">
            {issues.map((x) => (
              <li key={x.id} className="flex items-start justify-between gap-3 border-b border-border px-5 py-3 text-sm last:border-0">
                <div className="min-w-0">
                  <div className="font-medium">{x.title}</div>
                  <div className="text-xs text-muted-foreground">{x.detail}</div>
                </div>
                {x.target?.kind === "doc" && x.target.side ? (
                  <DocLink doc={{ id: x.target.id, side: x.target.side }} className="shrink-0 text-primary">Review</DocLink>
                ) : x.target && x.target.kind !== "doc" ? (
                  <PartnerLink id={x.target.id} kind={x.target.kind} className="shrink-0 text-primary">Open profile</PartnerLink>
                ) : (
                  <Pill tone={x.tone === "danger" ? "danger" : x.tone}>{x.tone === "info" ? "Flagged" : "Check"}</Pill>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

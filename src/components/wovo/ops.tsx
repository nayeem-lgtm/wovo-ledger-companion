import { Link } from "@tanstack/react-router";
import { ArrowDownRight, ArrowUpRight, Camera } from "lucide-react";
import { useState, type ReactNode } from "react";

import {
  COMPLIANCE_TODO,
  FUNNEL,
  FUNNEL_STAGES,
  ILLUSTRATIVE_MIX,
  ILLUSTRATIVE_VERTICALS,
  ILLUSTRATIVE_WEEKS,
  MANAGER_ATTAINMENT,
  SIMPLE_MODULES,
  SNAPSHOT,
  SNAPSHOT_LABEL,
  TASKS,
  TEAM_MANAGERS,
  TOP_ADVERTISERS,
  TOP_PUBLISHERS,
  type Trio,
} from "@/lib/wovo-snapshot";
import { cn } from "@/lib/utils";

import { Empty, Kpi, PageHeader, Panel, Pill, labelCls } from "./ui";

function SnapshotBar({ children }: { children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-info/30 bg-info/10 px-3 py-2 text-[11px] text-info">
      <Camera className="size-3.5 shrink-0" strokeWidth={1.5} />
      <span className="font-semibold">{SNAPSHOT_LABEL}</span>
      <span className="min-w-0">{children ?? "Rounded aggregate figures captured once. Not live data and not official financial results. Read-only."}</span>
      <Link to="/" className="ml-auto shrink-0 rounded-sm underline-offset-2 hover:underline focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring">
        Accounting overview (demo ledger)
      </Link>
    </div>
  );
}
function Illustrative({ children }: { children?: ReactNode }) {
  return <Pill tone="warning">{children ?? "Illustrative · fictional rows"}</Pill>;
}
function Chips<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn("h-7 rounded-md border px-2.5 text-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring", value === o.value ? "border-primary bg-primary/10 font-medium text-foreground" : "border-border text-muted-foreground hover:text-foreground")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
function Change({ v }: { v: string }) {
  const down = v.startsWith("-");
  return (
    <span className={cn("inline-flex items-center gap-0.5", down ? "text-destructive" : "text-primary")}>
      {down ? <ArrowDownRight className="size-3" strokeWidth={1.5} /> : <ArrowUpRight className="size-3" strokeWidth={1.5} />}
      {v} vs prior
    </span>
  );
}
function TrioCards({ trio }: { trio: Trio | undefined }) {
  const items: [string, string | undefined, string | undefined][] = [
    ["Revenue", trio?.revenue, trio?.change[0]],
    ["Payout", trio?.payout, trio?.change[1]],
    ["Profit", trio?.profit, trio?.change[2]],
  ];
  return (
    <>
      {items.map(([label, value, change]) => (
        <Kpi key={label} label={label} value={value ?? "—"} sub={change ? <Change v={change} /> : "Not captured in the snapshot"} />
      ))}
    </>
  );
}
function StatusPill({ s }: { s: string }) {
  const tone = /^(Active|Approved|Live|Done|Resolved)$/.test(s) ? "success" : /^(Denied|Blocked|Missing|Paused)$/.test(s) ? "danger" : /^(Open|Pending|Testing|In review|Changes requested|Under appeal)$/.test(s) ? "warning" : /^(Read-only)$/.test(s) ? "neutral" : "info";
  return <Pill tone={tone}>{s}</Pill>;
}
function Table({ columns, rows, right = [] }: { columns: string[]; rows: ReactNode[][]; right?: number[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
            {columns.map((c, i) => <th key={c} scope="col" className={cn("whitespace-nowrap px-2 py-2 font-medium first:pl-4 last:pr-4", right.includes(i) ? "text-right" : "text-left")}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-border/60 last:border-0 hover:bg-accent/40">
              {r.map((c, j) => <td key={j} className={cn("px-2 py-2 first:pl-4 last:pr-4", right.includes(j) && "text-right tabular-nums")}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 ? <Empty>Nothing matches these filters.</Empty> : null}
    </div>
  );
}
function ShareBars({ rows }: { rows: { name: string; share: number }[] }) {
  return (
    <ul className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={r.name} className="grid grid-cols-[120px_minmax(0,1fr)_40px] items-center gap-2 text-xs">
          <span className="truncate">{r.name}</span>
          <span className="h-2 overflow-hidden rounded-full bg-muted">
            <span className={cn("block h-full rounded-full", ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-5", "bg-chart-4"][i % 5])} style={{ width: `${r.share}%` }} />
          </span>
          <span className="text-right tabular-nums text-muted-foreground">~{r.share}%</span>
        </li>
      ))}
    </ul>
  );
}
const publisherRows = () =>
  TOP_PUBLISHERS.map((p) => [<span className="font-medium">{p.name}</span>, <StatusPill s={p.status} />, p.tier, p.revenue, p.cvr, String(p.score)]);

const RANGES = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7d", label: "7d" },
  { value: "month", label: "This month" },
  { value: "lastMonth", label: "Last month" },
  { value: "year", label: "This year" },
  { value: "custom", label: "Custom" },
];

function AffiliatesDashboard() {
  const [range, setRange] = useState("month");
  const [mix, setMix] = useState<"revenue" | "payout" | "profit">("revenue");
  const [status, setStatus] = useState("Open");
  const [type, setType] = useState("All types");
  const a = SNAPSHOT.affiliates;
  const trio = a.ranges[range];
  const todo = COMPLIANCE_TODO.filter((t) => (status === "All" || t.status === status) && (type === "All types" || t.type === type));
  const peak = Math.max(...ILLUSTRATIVE_WEEKS);
  return (
    <div>
      <PageHeader title="Affiliates · Dashboard" subtitle="Read-only demo layout" actions={<Chips label="Date range" value={range} onChange={setRange} options={RANGES} />} />
      <SnapshotBar />
      <p className="mb-2 text-[11px] text-muted-foreground">{trio ? trio.basis : "This range was not captured on Dec 28, 2026. Captured ranges: 7d, This month and Last month."}</p>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-7">
        <TrioCards trio={trio} />
        <Kpi label="Active publishers" value={a.activePublishers} sub="At capture" />
        <Kpi label="In testing" value={a.inTesting} sub="At capture" />
        <Kpi label="Compliance flags" value={a.complianceFlags} sub="At capture" tone="warning" />
        <Kpi label="Compliance submissions" value={a.complianceSubmissions} sub="Total at capture" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Weekly revenue" action={<Illustrative>Illustrative shape · weekly values not captured</Illustrative>}>
          <div className="flex h-40 items-end gap-2" role="img" aria-label="Illustrative weekly revenue bars without values">
            {ILLUSTRATIVE_WEEKS.map((w, i) => (
              <div key={i} className="flex h-full flex-1 flex-col justify-end gap-1">
                <div className="rounded-sm bg-chart-1/80" style={{ height: `${(w / peak) * 100}%` }} />
                <div className="text-center text-[10px] text-muted-foreground">W{i + 1}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">Bars show a made-up shape for layout only. No weekly amounts exist in the snapshot.</p>
        </Panel>
        <Panel title="Traffic / network mix" action={<Chips label="Mix measure" value={mix} onChange={setMix} options={[{ value: "revenue", label: "Revenue" }, { value: "payout", label: "Payout" }, { value: "profit", label: "Profit" }]} />}>
          <ShareBars rows={ILLUSTRATIVE_MIX.map((m) => ({ name: m.name, share: m[mix] }))} />
          <div className="mt-3"><Illustrative>Illustrative split · the real mix was not captured</Illustrative></div>
        </Panel>
      </div>
      <Panel title="Top publishers · 30-day revenue" className="mt-4" bodyClassName="p-0" action={<Illustrative />}>
        <Table columns={["Publisher", "Status", "Tier", "Revenue / 30d", "CVR", "Performance score"]} right={[3, 4, 5]} rows={publisherRows()} />
      </Panel>
      <Panel title="Compliance to-do" className="mt-4" bodyClassName="p-0" action={<Illustrative />}>
        <div className="flex flex-wrap gap-3 border-b border-border p-3">
          <Chips label="Status" value={status} onChange={setStatus} options={["Open", "Pending", "In progress", "Approved", "Denied", "All"].map((s) => ({ value: s, label: s }))} />
          <Chips label="Type" value={type} onChange={setType} options={["All types", "Inbound", "Transfer", "Lead Generation"].map((s) => ({ value: s, label: s }))} />
        </div>
        <Table columns={["Publisher", "Type", "Item", "Submitted", "Status"]} rows={todo.map((t) => [<span className="font-medium">{t.publisher}</span>, t.type, t.item, t.submitted, <StatusPill s={t.status} />])} />
      </Panel>
    </div>
  );
}

function PerformancePage() {
  const p = SNAPSHOT.performance;
  return (
    <div>
      <PageHeader title="Affiliates · Performance" subtitle="30-day view · read-only demo layout" />
      <SnapshotBar />
      <p className="mb-2 text-[11px] text-muted-foreground">{p.trio.basis}</p>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <TrioCards trio={p.trio} />
        <Kpi label="Active publishers" value={p.active} sub={`of ${p.total} total`} />
        <Kpi label="Average CVR" value={p.avgCvr} sub="At capture" />
        <Kpi label="Average score" value={p.avgScore} sub="At capture" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Top publishers" bodyClassName="p-0" action={<Illustrative />}>
          <Table columns={["Publisher", "Status", "Tier", "Revenue / 30d", "CVR", "Score"]} right={[3, 4, 5]} rows={publisherRows()} />
        </Panel>
        <Panel title="Manager attainment" action={<Illustrative>Fictional managers and targets</Illustrative>}>
          <ul className="space-y-3">
            {MANAGER_ATTAINMENT.map((m) => (
              <li key={m.name} className="text-xs">
                <div className="flex justify-between gap-2">
                  <span className="font-medium">{m.name} <span className="font-normal text-muted-foreground">· {m.publishers} publishers</span></span>
                  <span className="tabular-nums">{m.actual} of {m.target} · {m.pct}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className={cn("h-full rounded-full", m.pct >= 100 ? "bg-chart-1" : m.pct >= 80 ? "bg-chart-2" : "bg-chart-3")} style={{ width: `${Math.min(m.pct, 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function AdvertiserDashboard() {
  const a = SNAPSHOT.advertiser;
  const [status, setStatus] = useState("All");
  const tasks = TASKS.filter((t) => status === "All" || t.status === status);
  return (
    <div>
      <PageHeader title="Advertiser · Dashboard" subtitle="Read-only demo layout" />
      <SnapshotBar>Rounded aggregate figures captured once. Pipeline is an estimate of potential business, not revenue. Not live and not official financial results.</SnapshotBar>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Advertisers tracked" value={a.tracked} sub="At capture" />
        <Kpi label="Pipeline" value={a.pipeline} sub="Not revenue" />
        <Kpi label="Active" value={a.active} sub={`${a.inactive} inactive`} />
        <Kpi label="Live" value={a.live} sub={`${a.liveMtd} went live this month`} tone="success" />
        <Kpi label="Inactive" value={a.inactive} sub="At capture" />
        <Kpi label="Live · month to date" value={a.liveMtd} sub="December to Dec 28" />
        <Kpi label="Stuck" value={a.stuck} sub="Need attention" tone="warning" />
        <Kpi label="Weekly pipeline added" value={a.weeklyPipeline} sub="8-week window" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="Vertical mix" action={<Illustrative>Illustrative split · not captured</Illustrative>}>
          <ShareBars rows={ILLUSTRATIVE_VERTICALS} />
        </Panel>
        <Panel title="Top advertisers by pipeline" bodyClassName="p-0" action={<Illustrative />}>
          <Table columns={["Advertiser", "Vertical", "Stage", "Owner", "Pipeline"]} right={[4]} rows={TOP_ADVERTISERS.map((x) => [<span className="font-medium">{x.name}</span>, x.vertical, <StatusPill s={x.stage} />, <span className="text-muted-foreground">{x.owner}</span>, x.pipeline])} />
        </Panel>
      </div>
      <Panel title="Task & To-Do Hub" className="mt-4" bodyClassName="p-0" action={<Illustrative />}>
        <div className="border-b border-border p-3">
          <Chips label="Task status" value={status} onChange={setStatus} options={["All", "Open", "In progress", "Done"].map((s) => ({ value: s, label: s }))} />
        </div>
        <Table columns={["Task", "Advertiser", "Owner", "Due", "Status"]} rows={tasks.map((t) => [<span className="font-medium">{t.task}</span>, t.advertiser, <span className="text-muted-foreground">{t.owner}</span>, t.due, <StatusPill s={t.status} />])} />
      </Panel>
    </div>
  );
}

function TeamPerformance() {
  const [range, setRange] = useState("month");
  const t = SNAPSHOT.team[range];
  const bar = (v: number, target: number, lowerBetter = false) => {
    const ok = lowerBetter ? v <= target : v >= target;
    return (
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", ok ? "bg-chart-1" : "bg-chart-3")} style={{ width: `${Math.min((lowerBetter ? target / Math.max(v, 0.1) : v / target) * 100, 100)}%` }} />
      </div>
    );
  };
  return (
    <div>
      <PageHeader title="Advertiser · Team Performance" subtitle="Read-only demo layout" actions={<Chips label="Date range" value={range} onChange={setRange} options={[{ value: "month", label: "This month" }, { value: "7d", label: "7d" }]} />} />
      <SnapshotBar />
      <p className="mb-2 text-[11px] text-muted-foreground">{t?.label}</p>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Kpi label="Buyers created" value={t?.created ?? "—"} />
        <Kpi label="Went live" value={t?.live ?? "—"} />
        <Kpi label="Avg days to live" value={t?.days ?? "—"} sub="Lower is better" />
        <Kpi label="Conversion" value={t?.conversion ?? "—"} sub="Created to live" />
        <Kpi label="Pipeline in range" value={t?.pipeline ?? "—"} sub="Not revenue" />
      </div>
      <div className="mb-2 flex items-center gap-2">
        <span className={labelCls}>Manager KPI cards</span>
        <Illustrative>Fictional managers, targets and bonus tiers</Illustrative>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {TEAM_MANAGERS.map((m) => (
          <Panel key={m.name} title={m.name}>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between"><dt className="text-muted-foreground">Active handling</dt><dd className="tabular-nums">{m.active} buyers</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Buyer portfolio</dt><dd className="tabular-nums">{m.portfolio}</dd></div>
              <div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Onboarding count</dt><dd className="tabular-nums">{m.onboarding} / target {m.targets.onboarding}</dd></div>
                {bar(m.onboarding, m.targets.onboarding)}
              </div>
              <div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Avg onboarding time</dt><dd className="tabular-nums">{m.avgDays.toFixed(1)} d / target {m.targets.avgDays} d</dd></div>
                {bar(m.avgDays, m.targets.avgDays, true)}
                <div className="mt-0.5 text-[10px] text-muted-foreground">Lower is better</div>
              </div>
              <div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Outreach emails</dt><dd className="tabular-nums">{m.emails} / target {m.targets.emails}</dd></div>
                {bar(m.emails, m.targets.emails)}
              </div>
              <div className="flex justify-between border-t border-border pt-2"><dt className="text-muted-foreground">Bonus tier</dt><dd>{m.bonus}</dd></div>
            </dl>
          </Panel>
        ))}
      </div>
    </div>
  );
}

function BuyerFunnel() {
  return (
    <div>
      <PageHeader title="Advertiser · Buyer Funnel" subtitle="Read-only demo layout" />
      <SnapshotBar>Layout of the existing Wovo funnel. The buyers below are fictional and are not the accounting demo buyers.</SnapshotBar>
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
        {FUNNEL_STAGES.map((s, i) => {
          const items = FUNNEL.filter((f) => f.stage === i);
          return (
            <Panel key={s} title={`${i + 1}. ${s}`} action={<span className="rounded-full bg-muted px-1.5 text-[10px] tabular-nums text-muted-foreground">{items.length}</span>} bodyClassName="p-2">
              <ul className="space-y-2">
                {items.map((f) => (
                  <li key={f.name} className="rounded-md border border-border bg-background px-2.5 py-2 text-xs">
                    <div className="font-medium">{f.name}</div>
                    <div className="text-[11px] text-muted-foreground">{f.owner}</div>
                    <div className="mt-1">{i === 4 ? <Pill tone="success">Live</Pill> : <Pill tone={f.days > 10 ? "warning" : "neutral"}>{f.days} days in stage</Pill>}</div>
                  </li>
                ))}
                {items.length === 0 ? <li className="px-2 py-3 text-[11px] text-muted-foreground">No buyers in this stage.</li> : null}
              </ul>
            </Panel>
          );
        })}
      </div>
      <div className="mt-3"><Illustrative /></div>
    </div>
  );
}

function SimpleModule({ slug, title }: { slug: string; title: string }) {
  const m = SIMPLE_MODULES[slug];
  const [q, setQ] = useState("");
  if (!m) {
    return (
      <div>
        <PageHeader title={title} subtitle="Read-only demo placeholder" />
        <Panel><p className="text-sm text-muted-foreground">Existing Wovo module – unchanged. It is not part of this prototype.</p></Panel>
      </div>
    );
  }
  const rows = m.rows.filter((r) => !q || r.join(" ").toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader title={title} subtitle={m.intro} />
      <SnapshotBar>Existing Wovo module – unchanged. Illustrative read-only layout with fictional rows; nothing here reads from or writes to a live system.</SnapshotBar>
      <Panel bodyClassName="p-0" title={`${rows.length} of ${m.rows.length} rows`} action={<Illustrative />}>
        <div className="border-b border-border p-3">
          <input aria-label={`Search ${title}`} placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} className="h-8 w-full max-w-xs rounded-md border border-border bg-input px-2.5 text-xs placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring" />
        </div>
        <Table columns={m.columns} rows={rows.map((r) => r.map((c, i) => (i === m.statusColumn ? <StatusPill s={c} /> : i === 0 ? <span className="font-medium">{c}</span> : c)))} />
      </Panel>
    </div>
  );
}

export function OpsModule({ slug, title }: { slug: string; title: string }) {
  if (slug === "affiliate-dashboard") return <AffiliatesDashboard />;
  if (slug === "performance") return <PerformancePage />;
  if (slug === "advertiser-dashboard") return <AdvertiserDashboard />;
  if (slug === "team-performance") return <TeamPerformance />;
  if (slug === "buyer-funnel") return <BuyerFunnel />;
  return <SimpleModule slug={slug} title={title} />;
}

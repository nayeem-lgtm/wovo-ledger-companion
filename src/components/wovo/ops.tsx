import { Link } from "@tanstack/react-router";
import { WishlistSheet } from "./wishlist";
import { ArrowDown, ArrowRight, ArrowUp, CalendarDays, CircleDollarSign, ClipboardCheck, FlaskConical, HandCoins, ListChecks, Radio, Search, ShieldAlert, TrendingUp, TriangleAlert, Users, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts";

import {
  COMPLIANCE_TODO,
  FUNNEL,
  FUNNEL_STAGES,
  ILLUSTRATIVE_NETWORK_SHARE,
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
  WEEKLY_7D_SHAPE,
  type Trio,
} from "@/lib/wovo-snapshot";
import { cn } from "@/lib/utils";

import { Empty, Kpi, PageHeader, Panel, Pick, Pill, Segmented, TierTag, inputCls, labelCls } from "./ui";

const NOT_LIVE = "Not live.";

/** Compact status pill beside the page toolbar: the figures are a dated capture, never live. */
function SnapshotPill() {
  return (
    <span title={`${SNAPSHOT_LABEL}. Rounded aggregate figures captured once. Not official financial results. Read-only.`} className="inline-flex h-7 items-center gap-2 whitespace-nowrap rounded-md border border-border bg-card px-2.5 text-xs text-muted-foreground">
      <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
      WOVO snapshot · Dec 28
    </span>
  );
}
function Illustrative({ children }: { children?: ReactNode }) {
  return <Pill tone="warning" dot={false}>{children ?? "Illustrative"}</Pill>;
}
function Change({ v }: { v: string }) {
  const down = v.startsWith("-");
  const Arrow = down ? ArrowDown : ArrowUp;
  return (
    <span className="inline-flex items-center gap-1">
      <span className={cn("inline-flex items-center gap-0.5 font-mono", down ? "text-destructive" : "text-primary")}>
        <Arrow className="size-3" strokeWidth={2} />
        {v.replace(/^[-+]/, "")}
      </span>
      vs last period
    </span>
  );
}
function TrioCards({ trio, suffix }: { trio: Trio | undefined; suffix: string }) {
  const items: [string, string | undefined, string | undefined, LucideIcon][] = [
    ["Revenue", trio?.revenue, trio?.change[0], CircleDollarSign],
    ["Payout", trio?.payout, trio?.change[1], HandCoins],
    ["Profit", trio?.profit, trio?.change[2], TrendingUp],
  ];
  return (
    <>
      {items.map(([label, value, change, icon]) => (
        <Kpi key={label} icon={icon} label={`${label} (${suffix})`} value={value ?? "—"} sub={change ? <Change v={change} /> : "Not captured in the snapshot"} />
      ))}
    </>
  );
}
function StatusPill({ s }: { s: string }) {
  const tone = /^(Active|Approved|Live|Done|Resolved)$/.test(s) ? "success" : /^(Denied|Blocked|Missing|Paused)$/.test(s) ? "danger" : /^(Open|Pending|Testing|In review|Changes requested|Under appeal)$/.test(s) ? "warning" : /^(Read-only)$/.test(s) ? "neutral" : "info";
  return <Pill tone={tone}>{s}</Pill>;
}
/** Native Wovo panel table: mono 10px header, 14px rows, mono right-aligned amounts. */
function Table({ columns, rows, right = [] }: { columns: string[]; rows: ReactNode[][]; right?: number[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border font-mono text-[10px] uppercase tracking-[1px] text-muted-foreground">
            {columns.map((c, i) => <th key={c} scope="col" className={cn("whitespace-nowrap px-5 py-2 font-medium", right.includes(i) ? "text-right" : "text-left")}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/60">
              {r.map((c, j) => <td key={j} className={cn("px-5 py-3", right.includes(j) && "whitespace-nowrap text-right font-mono")}>{c}</td>)}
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
    <ul className="space-y-4">
      {rows.map((r, i) => (
        <li key={r.name} className="text-sm">
          <div className="mb-1.5 flex justify-between gap-2">
            <span className="truncate">{r.name}</span>
            <span className="font-mono text-xs text-muted-foreground">~{r.share}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-sm bg-muted">
            <div className={cn("h-full rounded-sm", ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-5", "bg-chart-4"][i % 5])} style={{ width: `${r.share}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const AXIS_TICK = { fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "var(--font-mono)" };
const kTick = (v: number) => (v === 0 ? "$0" : `$${Number(v.toFixed(1))}k`);
const parseK = (s: string | undefined) => (s ? Number.parseFloat(s.replace(/[$,k]/g, "")) : 0);

/** Card with a mono aggregate, a small delta chip and a mint area line. */
function TrendCard({ label, total, change, data, valued, note, id }: { label: string; total: string; change?: string | undefined; data: { w: string; v: number }[]; valued: boolean; note: string; id: string }) {
  const down = change?.startsWith("-");
  return (
    <section className="flex min-w-0 flex-col rounded-lg border border-border bg-card p-5 lg:col-span-2 lg:h-[340px]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className={labelCls}>{label}</div>
          <div className="mt-2 font-mono text-2xl font-semibold leading-8 tracking-[-0.24px]">{total}</div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Illustrative>Illustrative trend</Illustrative>
          {change ? (
            <span className={cn("inline-flex h-5 items-center gap-0.5 rounded-sm px-1.5 font-mono text-[11px]", down ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary")}>
              {down ? <ArrowDown className="size-3" strokeWidth={2} /> : <ArrowUp className="size-3" strokeWidth={2} />}
              {change.replace(/^[-+]/, "")}
            </span>
          ) : null}
        </div>
      </div>
      <div className="mt-3 h-[200px] min-h-0 lg:h-auto lg:flex-1" role="img" aria-label={`${label}: illustrative trend line. ${note}`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: valued ? 0 : -36, bottom: 0 }}>
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.3} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="w" tick={AXIS_TICK} axisLine={false} tickLine={false} padding={{ left: 12, right: 12 }} />
            <YAxis tick={valued ? AXIS_TICK : false} tickFormatter={kTick} axisLine={false} tickLine={false} width={52} />
            <Area type="monotone" dataKey="v" stroke="var(--chart-1)" strokeWidth={2} fill={`url(#${id})`} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{note}</p>
    </section>
  );
}

const MIX_SERIES = [
  { key: "revenue", label: "Revenue", color: "var(--chart-1)", dot: "bg-chart-1" },
  { key: "payout", label: "Payout", color: "var(--chart-2)", dot: "bg-chart-2" },
  { key: "profit", label: "Profit", color: "var(--chart-3)", dot: "bg-chart-3" },
] as const;

function TrafficMix({ trio, suffix }: { trio: Trio | undefined; suffix: string }) {
  const data = ILLUSTRATIVE_NETWORK_SHARE.map((n) => ({
    name: n.name,
    revenue: Number((parseK(trio?.revenue) * n.share).toFixed(1)),
    payout: Number((parseK(trio?.payout) * n.share).toFixed(1)),
    profit: Number((parseK(trio?.profit) * n.share).toFixed(1)),
  }));
  return (
    <section className="flex min-w-0 flex-col rounded-lg border border-border bg-card p-5 lg:h-[340px]">
      <div className="flex items-center justify-between gap-2">
        <div className={labelCls}>Traffic mix ({suffix})</div>
        <Illustrative>Illustrative split</Illustrative>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {MIX_SERIES.map((s) => (
          <li key={s.key} className="inline-flex items-center gap-1.5">
            <span className={cn("size-2 rounded-xs", s.dot)} aria-hidden="true" />
            {s.label}
          </li>
        ))}
      </ul>
      {trio ? (
        <div className="mt-2 h-[200px] min-h-0 lg:h-auto lg:flex-1" role="img" aria-label="Illustrative grouped bars of revenue, payout and profit for Callgrid and Everflow">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barCategoryGap="22%" barGap={3}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" horizontal={false} />
              <XAxis type="number" tick={AXIS_TICK} tickFormatter={kTick} axisLine={false} tickLine={false} tickCount={4} />
              <YAxis type="category" dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} width={68} />
              {MIX_SERIES.map((s) => <Bar key={s.key} dataKey={s.key} fill={s.color} radius={[0, 3, 3, 0]} isAnimationActive={false} />)}
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">Not captured in the snapshot</div>
      )}
      <p className="mt-2 text-xs text-muted-foreground">The split by source was not captured. Bars divide the captured totals by made-up shares.</p>
    </section>
  );
}

const RANGES: { value: string; label: ReactNode; suffix: string }[] = [
  { value: "today", label: "Today", suffix: "Today" },
  { value: "yesterday", label: "Yesterday", suffix: "Yesterday" },
  { value: "7d", label: "7d", suffix: "7D" },
  { value: "month", label: "This month", suffix: "MTD" },
  { value: "lastMonth", label: "Last month", suffix: "Last month" },
  { value: "year", label: "This year", suffix: "YTD" },
  { value: "custom", label: <><CalendarDays className="size-3" strokeWidth={1.5} />Custom</>, suffix: "Custom" },
];
const WEEKS_8 = ILLUSTRATIVE_WEEKS.map((v, i) => ({ w: `W${46 + i}`, v }));

function ViewAll({ slug }: { slug: string }) {
  return (
    <Link to="/module/$slug" params={{ slug }} className="inline-flex items-center gap-1 rounded-sm text-xs text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring">
      View all <ArrowRight className="size-3" strokeWidth={1.5} />
    </Link>
  );
}
const publisherCell = (name: string) => <span className="font-medium">{name}</span>;

function AffiliatesDashboard() {
  const [range, setRange] = useState("7d");
  const [status, setStatus] = useState("Open");
  const [type, setType] = useState("All types");
  const [q, setQ] = useState("");
  const a = SNAPSHOT.affiliates;
  const trio = a.ranges[range];
  const suffix = RANGES.find((r) => r.value === range)?.suffix ?? "";
  const todo = COMPLIANCE_TODO.filter((t) => (status === "All" || t.status === status) && (type === "All types" || t.type === type) && (!q || `${t.publisher} ${t.item}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        subtitle="Snapshot of publisher performance and pipeline health."
        actions={
          <>
            <Segmented label="Date range" value={range} onChange={setRange} options={RANGES} />
            <SnapshotPill />
          </>
        }
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <TrioCards trio={trio} suffix={suffix} />
        <Kpi icon={Users} label="Active publishers" value={a.activePublishers} sub="At capture · Dec 28" />
        <Kpi icon={FlaskConical} label="In testing" value={a.inTesting} sub="At capture · Dec 28" />
        <Kpi icon={ShieldAlert} label="Compliance flags" value={a.complianceFlags} sub="At capture · Dec 28" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <TrendCard
          id="affWeekly"
          label="Weekly revenue"
          total={trio?.revenue ?? "—"}
          change={trio?.change[0]}
          data={range === "7d" ? WEEKLY_7D_SHAPE : trio ? WEEKS_8 : []}
          valued={range === "7d"}
          note={trio ? (range === "7d" ? `${trio.basis}. Weekly points follow the captured line shape; they are not statistics.` : `${trio.basis}. Weekly values were not captured, so the line is a made-up shape without a scale.`) : "This range was not captured on Dec 28, 2026. Captured ranges: 7d, This month and Last month."}
        />
        <TrafficMix trio={trio} suffix={suffix} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Top publishers" subtitle="By 30-day revenue · fictional rows" bodyClassName="p-0" action={<ViewAll slug="performance" />}>
          <Table columns={["Publisher", "Status", "Tier", "Revenue"]} right={[3]} rows={TOP_PUBLISHERS.map((p) => [publisherCell(p.name), <StatusPill s={p.status} />, <TierTag tier={p.tier} />, p.revenue])} />
        </Panel>
        <Panel
          icon={<ClipboardCheck className="size-4 shrink-0 text-primary" strokeWidth={1.5} />}
          title="Compliance to-do"
          subtitle="Submissions waiting for review · fictional rows"
          bodyClassName="p-0"
          action={<Pill dot={false}>{a.complianceSubmissions} results</Pill>}
        >
          <div className="space-y-3 border-b border-border px-5 py-3">
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" strokeWidth={1.5} />
                <input aria-label="Search compliance to-do" placeholder="Search submissions" className={cn(inputCls, "pl-9")} value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <div className="w-40 shrink-0"><Pick label="Type" value={type} onChange={setType} options={["All types", "Inbound", "Transfer", "Lead Generation"].map((s) => ({ value: s, label: s }))} /></div>
            </div>
            <Segmented label="Status" value={status} onChange={setStatus} options={["Open", "Pending", "In progress", "Approved", "Denied", "All"].map((s) => ({ value: s, label: s }))} />
          </div>
          <ul>
            {todo.map((t) => (
              <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-5 py-3 last:border-0">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{t.publisher}</div>
                  <div className="truncate text-xs text-muted-foreground">{t.item} · {t.type}</div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-mono text-xs text-muted-foreground">{t.submitted}</span>
                  <StatusPill s={t.status} />
                </div>
              </li>
            ))}
          </ul>
          {todo.length === 0 ? <Empty>Nothing matches these filters.</Empty> : null}
        </Panel>
      </div>
    </div>
  );
}

function PerformancePage() {
  const p = SNAPSHOT.performance;
  return (
    <div>
      <PageHeader eyebrow="Affiliates" title="Performance" subtitle={`30-day snapshot. ${p.trio.basis}. ${NOT_LIVE}`} actions={<SnapshotPill />} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <TrioCards trio={p.trio} suffix="30D" />
        <Kpi icon={Users} label="Active publishers" value={p.active} sub={`of ${p.total} total`} />
        <Kpi icon={Radio} label="Average CVR" value={p.avgCvr} sub="At capture · Dec 28" />
        <Kpi icon={TrendingUp} label="Average score" value={p.avgScore} sub="At capture · Dec 28" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Top publishers" subtitle="By 30-day revenue · fictional rows" className="lg:col-span-2" bodyClassName="p-0" action={<Illustrative />}>
          <Table columns={["Publisher", "Status", "Tier", "Revenue / 30d", "CVR", "Score"]} right={[3, 4, 5]} rows={TOP_PUBLISHERS.map((x) => [publisherCell(x.name), <StatusPill s={x.status} />, <TierTag tier={x.tier} />, x.revenue, x.cvr, String(x.score)])} />
        </Panel>
        <Panel title="Manager attainment" subtitle="Fictional managers and targets" action={<Illustrative />}>
          <ul className="space-y-4">
            {MANAGER_ATTAINMENT.map((m) => (
              <li key={m.name} className="text-sm">
                <div className="flex justify-between gap-2">
                  <span className="truncate font-medium">{m.name}</span>
                  <span className="shrink-0 font-mono text-xs">{m.pct}%</span>
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">{m.publishers} publishers · {m.actual} of {m.target}</div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-sm bg-muted">
                  <div className={cn("h-full rounded-sm", m.pct >= 100 ? "bg-chart-1" : m.pct >= 80 ? "bg-chart-2" : "bg-chart-3")} style={{ width: `${Math.min(m.pct, 100)}%` }} />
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
      <PageHeader eyebrow="Advertiser" title="Advertiser Dashboard" subtitle={`Snapshot of advertiser pipeline and onboarding health. Pipeline is potential business, not revenue. ${NOT_LIVE}`} actions={<SnapshotPill />} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={CircleDollarSign} label="Pipeline value" value={a.pipeline} sub="Estimate · not revenue" />
        <Kpi icon={Users} label="Active advertisers" value={a.active} sub={`of ${a.tracked} tracked · ${a.inactive} inactive`} />
        <Kpi icon={Radio} label="Live advertisers" value={a.live} sub={`${a.liveMtd} went live this month`} />
        <Kpi icon={TriangleAlert} label="Stuck in funnel" value={a.stuck} sub="Need attention" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <TrendCard id="advWeekly" label="Weekly pipeline added" total={a.weeklyPipeline} data={WEEKS_8} valued={false} note="8-week window. Only the total was captured, so the line is a made-up shape without a scale." />
        <Panel title="Vertical mix" subtitle="Share of pipeline · not captured" action={<Illustrative />} className="lg:h-[340px]">
          <ShareBars rows={ILLUSTRATIVE_VERTICALS} />
        </Panel>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Top advertisers" subtitle="By pipeline value · fictional rows" bodyClassName="p-0" action={<ViewAll slug="buyer-funnel" />}>
          <Table columns={["Advertiser", "Stage", "Pipeline"]} right={[2]} rows={TOP_ADVERTISERS.map((x) => [<div className="min-w-0"><div className="font-medium">{x.name}</div><div className="text-xs text-muted-foreground">{x.vertical} · {x.owner}</div></div>, <StatusPill s={x.stage} />, x.pipeline])} />
        </Panel>
        <Panel icon={<ListChecks className="size-4 shrink-0 text-primary" strokeWidth={1.5} />} title="Task & To-Do Hub" subtitle="Manage pipeline checks & critical duties · fictional rows" bodyClassName="p-0" action={<Segmented label="Task status" value={status} onChange={setStatus} options={[{ value: "All", label: "All" }, { value: "Open", label: "Open" }, { value: "In progress", label: "In progress" }, { value: "Done", label: "Completed" }]} />}>
          <ul>
            {tasks.map((t) => (
              <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-5 py-3 last:border-0">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{t.task}</div>
                  <div className="truncate text-xs text-muted-foreground">{t.advertiser} · {t.owner}</div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-mono text-xs text-muted-foreground">{t.due}</span>
                  <StatusPill s={t.status} />
                </div>
              </li>
            ))}
          </ul>
          {tasks.length === 0 ? <Empty>Nothing matches this filter.</Empty> : null}
        </Panel>
      </div>
    </div>
  );
}

function TeamPerformance() {
  const [range, setRange] = useState("month");
  const t = SNAPSHOT.team[range];
  const bar = (v: number, target: number, lowerBetter = false) => {
    const ok = lowerBetter ? v <= target : v >= target;
    return (
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-sm bg-muted">
        <div className={cn("h-full rounded-sm", ok ? "bg-chart-1" : "bg-chart-3")} style={{ width: `${Math.min((lowerBetter ? target / Math.max(v, 0.1) : v / target) * 100, 100)}%` }} />
      </div>
    );
  };
  return (
    <div>
      <PageHeader
        eyebrow="Advertiser"
        title="Team Performance"
        subtitle={`Snapshot · ${t?.label ?? ""}. ${NOT_LIVE}`}
        actions={
          <>
            <Segmented label="Date range" value={range} onChange={setRange} options={[{ value: "7d", label: "7d" }, { value: "month", label: "This month" }]} />
            <SnapshotPill />
          </>
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi label="Buyers created" value={t?.created ?? "—"} sub="In range" />
        <Kpi label="Went live" value={t?.live ?? "—"} sub="In range" />
        <Kpi label="Avg days to live" value={t?.days ?? "—"} sub="Lower is better" />
        <Kpi label="Conversion" value={t?.conversion ?? "—"} sub="Created to live" />
        <Kpi label="Pipeline in range" value={t?.pipeline ?? "—"} sub="Not revenue" />
      </div>
      <div className="mb-3 mt-6 flex items-center gap-2">
        <span className={labelCls}>Manager KPI cards</span>
        <Illustrative>Fictional managers, targets and bonus tiers</Illustrative>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {TEAM_MANAGERS.map((m) => (
          <Panel key={m.name} title={m.name}>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Active handling</dt><dd className="font-mono text-xs">{m.active} buyers</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Buyer portfolio</dt><dd className="font-mono text-xs">{m.portfolio}</dd></div>
              <div>
                <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Onboarding count</dt><dd className="font-mono text-xs">{m.onboarding} / {m.targets.onboarding}</dd></div>
                {bar(m.onboarding, m.targets.onboarding)}
              </div>
              <div>
                <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Avg onboarding time</dt><dd className="font-mono text-xs">{m.avgDays.toFixed(1)}d / {m.targets.avgDays}d</dd></div>
                {bar(m.avgDays, m.targets.avgDays, true)}
                <div className="mt-1 text-xs text-muted-foreground">Lower is better</div>
              </div>
              <div>
                <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Outreach emails</dt><dd className="font-mono text-xs">{m.emails} / {m.targets.emails}</dd></div>
                {bar(m.emails, m.targets.emails)}
              </div>
              <div className="flex justify-between gap-2 border-t border-border pt-3"><dt className="text-muted-foreground">Bonus tier</dt><dd>{m.bonus}</dd></div>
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
      <PageHeader eyebrow="Advertiser" title="Buyer Funnel" subtitle={`Layout of the Wovo funnel with fictional buyers, separate from the accounting demo buyers. ${NOT_LIVE}`} actions={<><Illustrative>Fictional rows</Illustrative><SnapshotPill /></>} />
      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
        {FUNNEL_STAGES.map((s, i) => {
          const items = FUNNEL.filter((f) => f.stage === i);
          return (
            <Panel key={s} title={s} subtitle={`Stage ${i + 1}`} action={<span className="font-mono text-xs text-muted-foreground">{items.length}</span>} bodyClassName="p-3">
              <ul className="space-y-2">
                {items.map((f) => (
                  <li key={f.name} className="rounded-md border border-border bg-background px-3 py-2.5 text-sm">
                    <div className="font-medium">{f.name}</div>
                    <div className="text-xs text-muted-foreground">{f.owner}</div>
                    <div className="mt-2">{i === 4 ? <Pill tone="success">Live</Pill> : <Pill tone={f.days > 10 ? "warning" : "neutral"}>{f.days}d in stage</Pill>}</div>
                  </li>
                ))}
                {items.length === 0 ? <li className="px-2 py-3 text-xs text-muted-foreground">No buyers in this stage.</li> : null}
              </ul>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

function SimpleModule({ slug, title }: { slug: string; title: string }) {
  const m = SIMPLE_MODULES[slug];
  const [q, setQ] = useState("");
  const [eyebrow = "Wovo", name = title] = title.split(" · ");
  if (!m) {
    return (
      <div>
        <PageHeader eyebrow={eyebrow} title={name} subtitle="Read-only demo placeholder" />
        <Panel><p className="text-sm text-muted-foreground">Existing Wovo module – unchanged. It is not part of this prototype.</p></Panel>
      </div>
    );
  }
  const rows = m.rows.filter((r) => !q || r.join(" ").toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader eyebrow={eyebrow} title={name} subtitle={`${m.intro} Existing Wovo module – unchanged; read-only layout with fictional rows. ${NOT_LIVE}`} actions={<SnapshotPill />} />
      <div className="mb-4 rounded-lg border border-border bg-card p-4">
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" strokeWidth={1.5} />
          <input aria-label={`Search ${name}`} placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} className={cn(inputCls, "pl-9")} />
        </div>
      </div>
      <Panel bodyClassName="p-0" title={`${rows.length} of ${m.rows.length} rows`} action={<Illustrative />}>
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
  if (slug === "affiliate-wishlist") return <WishlistSheet kind="affiliate" />;
  if (slug === "wishlist") return <WishlistSheet kind="advertiser" />;
  return <SimpleModule slug={slug} title={title} />;
}

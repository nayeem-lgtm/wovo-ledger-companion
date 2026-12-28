import { ArrowDown, ArrowUp, ChevronsUpDown, HelpCircle, type LucideIcon } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { DocView } from "@/lib/acct/engine";

export const inputCls =
  "h-9 w-full rounded-md border border-border bg-input px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50";
export const labelCls = "font-mono text-[10px] font-medium uppercase leading-4 tracking-[1.5px] text-muted-foreground";

export function PageHeader({ eyebrow = "Accounting", title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 flex-1 basis-72">
        <div className={labelCls}>{eyebrow}</div>
        <h1 className="mt-1 text-2xl font-semibold leading-8 tracking-[-0.6px]">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  icon,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-lg border border-border bg-card", className)}>
      {title ? (
        <header className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border px-5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {icon}
            <div className="min-w-0">
              <h2 className="truncate text-sm font-medium leading-5">{title}</h2>
              {subtitle ? <p className="truncate text-xs text-muted-foreground">{subtitle}</p> : null}
            </div>
          </div>
          {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
        </header>
      ) : null}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

type Tone = "neutral" | "success" | "warning" | "danger" | "info";
const toneCls: Record<Tone, string> = {
  neutral: "border-border bg-muted text-muted-foreground",
  success: "border-primary/30 bg-primary/10 text-primary",
  warning: "border-warning/30 bg-warning/10 text-warning",
  danger: "border-destructive/30 bg-destructive/10 text-destructive",
  info: "border-info/30 bg-info/10 text-info",
};
export function Pill({ tone = "neutral", children, className, dot = true }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn("inline-flex h-5 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 font-mono text-[10px] font-medium uppercase tracking-[0.5px]", toneCls[tone], className)}>
      {dot ? <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

const TIER_CODE: Record<string, string> = { Platinum: "S", Gold: "A", Silver: "B", Bronze: "3" };
/** Wovo shows tiers as square "TIER S / TIER A / TIER 3" tags. Display only: the stored tier is unchanged. */
export function TierTag({ tier }: { tier: string }) {
  const code = TIER_CODE[tier] ?? tier;
  return (
    <span
      title={`${tier} tier`}
      className={cn(
        "inline-flex h-5 items-center whitespace-nowrap rounded-sm border px-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.5px]",
        code === "S" ? "border-primary/30 bg-primary/10 text-primary" : code === "A" ? "border-info/30 bg-info/10 text-info" : "border-border bg-muted text-muted-foreground",
      )}
    >
      Tier {code}
    </span>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label: string; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex max-w-full flex-wrap items-center rounded-md border border-border bg-muted p-0.5", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-3 py-1 text-xs leading-4 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring",
            value === o.value ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const docTone: Record<DocView["key"], Tone> = {
  draft: "neutral",
  pending_review: "warning",
  issued: "info",
  partial: "info",
  paid: "success",
  void: "neutral",
};
export function DocStatus({ view }: { view: DocView }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Pill tone={docTone[view.key]}>{view.label}</Pill>
      {view.overdue ? <Pill tone="danger">Overdue {view.daysPastDue}d</Pill> : null}
    </span>
  );
}

export function Kpi({
  label,
  value,
  sub,
  tone,
  icon: Icon,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: "danger" | "warning" | "success";
  icon?: LucideIcon;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-card px-5 pb-[17px] pt-5">
      <div className="flex h-4 items-center justify-between gap-2">
        <div className={cn(labelCls, "truncate")}>{label}</div>
        {Icon ? <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" /> : null}
      </div>
      <div
        className={cn(
          "mt-3 truncate font-mono text-2xl font-semibold leading-8 tracking-[-0.24px]",
          tone === "danger" && "text-destructive",
          tone === "warning" && "text-warning",
          tone === "success" && "text-primary",
        )}
      >
        {value}
      </div>
      <div className="mt-[11px] h-4 truncate text-xs leading-4 text-muted-foreground">{sub}</div>
    </div>
  );
}

export function Field({ label, children, hint, error, className }: { label: string; children: ReactNode; hint?: ReactNode; error?: string | undefined; className?: string }) {
  return (
    <label className={cn("block min-w-0", className)}>
      <span className={cn(labelCls, "mb-1 block")}>{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-destructive">{error}</span> : hint ? <span className="mt-1 block text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

export function Pick({
  value,
  onChange,
  options,
  label,
  className,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  label: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled ?? false}>
      <SelectTrigger aria-label={label} className={cn("h-9 w-full gap-1 border-border bg-input px-3 text-sm shadow-none", className)}>
        <SelectValue>{options.find((o) => o.value === value)?.label ?? ""}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="text-sm">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function Help({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`Help: ${title}`} className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring">
          <HelpCircle className="size-3.5" strokeWidth={1.5} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 border-border p-4 text-sm">
        <div className={cn(labelCls, "mb-1.5")}>{title}</div>
        <div className="space-y-1.5">{children}</div>
      </PopoverContent>
    </Popover>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-5 py-10 text-center text-sm text-muted-foreground">{children}</div>;
}

export function KV({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1 text-sm">
      <span className="shrink-0 text-muted-foreground">{k}</span>
      <span className="min-w-0 text-right tabular-nums">{children}</span>
    </div>
  );
}

export interface Column<T> {
  key: string;
  header: string;
  align?: "right";
  sort?: (row: T) => string | number;
  cell: (row: T) => ReactNode;
  className?: string;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  rowLabel,
  empty = "Nothing to show for these filters.",
  initialSort,
  footer,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  rowLabel?: (row: T) => string;
  empty?: string;
  initialSort?: { key: string; dir: "asc" | "desc" };
  footer?: ReactNode;
}) {
  const [sort, setSort] = useState(initialSort ?? null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    const fn = col?.sort;
    if (!fn) return rows;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = fn(a);
      const y = fn(b);
      return x < y ? -dir : x > y ? dir : 0;
    });
  }, [rows, sort, columns]);

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-border">
            {columns.map((c) => {
              const active = sort?.key === c.key;
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={active ? (sort?.dir === "asc" ? "ascending" : "descending") : undefined}
                  className={cn("whitespace-nowrap bg-card px-3 py-2 text-left font-mono text-[10px] font-medium uppercase tracking-[1px] text-muted-foreground first:sticky first:left-0 first:z-[1] first:pl-5 last:pr-5", c.align === "right" && "text-right")}
                >
                  {c.sort ? (
                    <button
                      type="button"
                      onClick={() => setSort(active && sort?.dir === "asc" ? { key: c.key, dir: "desc" } : { key: c.key, dir: "asc" })}
                      className={cn("inline-flex items-center gap-1 uppercase tracking-[1px] hover:text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring", active && "text-foreground")}
                    >
                      {c.header}
                      {active ? sort?.dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : <ChevronsUpDown className="size-3 opacity-50" />}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr
              key={rowKey(row)}
              {...(onRowClick
                ? {
                    tabIndex: 0,
                    role: "button",
                    "aria-label": rowLabel ? rowLabel(row) : "Open row",
                    onClick: () => onRowClick(row),
                    onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        onRowClick(row);
                      }
                    },
                  }
                : {})}
              className={cn("group border-b border-border last:border-0 hover:bg-muted", onRowClick && "cursor-pointer focus-visible:bg-muted focus-visible:outline-hidden")}
            >
              {columns.map((c) => (
                <td key={c.key} className={cn("px-3 py-3 align-middle first:sticky first:left-0 first:z-[1] first:bg-card first:pl-5 last:pr-5 group-hover:first:bg-muted group-focus-visible:first:bg-muted", c.align === "right" && "whitespace-nowrap text-right tabular-nums", c.className)}>
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer ? <tfoot>{footer}</tfoot> : null}
      </table>
      {sorted.length === 0 ? <Empty>{empty}</Empty> : null}
    </div>
  );
}

export function TabBar<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { value: T; label: string; count?: number }[] }) {
  return (
    <div role="tablist" className="inline-flex max-w-full flex-wrap items-center rounded-md border border-border bg-muted p-0.5">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          type="button"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            "inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-3 py-1 text-xs leading-4 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring",
            value === t.value ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
          {t.count !== undefined ? <span className="font-mono text-[10px] tabular-nums text-muted-foreground">{t.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function DemoNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
      <span className="rounded-sm border border-warning/40 px-1 font-mono text-[9px] font-semibold tracking-[1px]">DEMO</span>
      <span className="min-w-0">{children}</span>
    </div>
  );
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).split('"').join('""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

import { ArrowDown, ArrowUp, ChevronsUpDown, HelpCircle } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { DocView } from "@/lib/acct/engine";

export const inputCls =
  "h-8 w-full rounded-md border border-border bg-input px-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50";
export const labelCls = "text-[10px] font-medium uppercase tracking-wider text-muted-foreground";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold leading-7 tracking-tight">{title}</h1>
        {subtitle ? <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-md border border-border bg-card shadow-panel", className)}>
      {title ? (
        <header className="flex min-h-10 items-center justify-between gap-2 border-b border-border px-4 py-2">
          <h2 className="truncate text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</h2>
          {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
        </header>
      ) : null}
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

type Tone = "neutral" | "success" | "warning" | "danger" | "info";
const toneCls: Record<Tone, string> = {
  neutral: "border-border bg-muted text-muted-foreground",
  success: "border-primary/30 bg-primary/10 text-primary",
  warning: "border-warning/30 bg-warning/10 text-warning",
  danger: "border-destructive/40 bg-destructive/10 text-destructive",
  info: "border-info/30 bg-info/10 text-info",
};
export function Pill({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-5 items-center whitespace-nowrap rounded-full border px-2 text-[10px] font-medium", toneCls[tone], className)}>
      {children}
    </span>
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
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: "danger" | "warning" | "success";
}) {
  return (
    <div className="min-w-0 rounded-md border border-border bg-card px-3.5 py-3 shadow-panel">
      <div className={labelCls}>{label}</div>
      <div
        className={cn(
          "mt-1 truncate text-lg font-semibold tabular-nums",
          tone === "danger" && "text-destructive",
          tone === "warning" && "text-warning",
          tone === "success" && "text-primary",
        )}
      >
        {value}
      </div>
      {sub ? <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{sub}</div> : null}
    </div>
  );
}

export function Field({ label, children, hint, error, className }: { label: string; children: ReactNode; hint?: ReactNode; error?: string | undefined; className?: string }) {
  return (
    <label className={cn("block min-w-0", className)}>
      <span className={cn(labelCls, "mb-1 block")}>{label}</span>
      {children}
      {error ? <span className="mt-1 block text-[11px] text-destructive">{error}</span> : hint ? <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span> : null}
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
      <SelectTrigger aria-label={label} className={cn("h-8 w-full gap-1 border-border bg-input px-2.5 text-xs shadow-none", className)}>
        <SelectValue>{options.find((o) => o.value === value)?.label ?? ""}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="text-xs">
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
      <PopoverContent align="end" className="w-80 border-border p-3 text-xs leading-relaxed">
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</div>
        <div className="space-y-1.5">{children}</div>
      </PopoverContent>
    </Popover>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-4 py-8 text-center text-xs text-muted-foreground">{children}</div>;
}

export function KV({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1 text-xs">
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
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="border-b border-border">
            {columns.map((c) => {
              const active = sort?.key === c.key;
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={active ? (sort?.dir === "asc" ? "ascending" : "descending") : undefined}
                  className={cn("whitespace-nowrap px-2 py-2 text-left text-[10px] font-medium uppercase tracking-wider text-muted-foreground first:pl-4 last:pr-4", c.align === "right" && "text-right")}
                >
                  {c.sort ? (
                    <button
                      type="button"
                      onClick={() => setSort(active && sort?.dir === "asc" ? { key: c.key, dir: "desc" } : { key: c.key, dir: "asc" })}
                      className={cn("inline-flex items-center gap-1 uppercase tracking-wider hover:text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring", active && "text-foreground")}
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
              className={cn("border-b border-border/60 last:border-0", onRowClick && "cursor-pointer hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:outline-hidden")}
            >
              {columns.map((c) => (
                <td key={c.key} className={cn("px-2 py-2 align-middle first:pl-4 last:pr-4", c.align === "right" && "text-right tabular-nums", c.className)}>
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
    <div role="tablist" className="flex flex-wrap gap-1 border-b border-border">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          type="button"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            "-mb-px inline-flex h-9 items-center gap-1.5 border-b-2 px-3 text-xs font-medium focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring",
            value === t.value ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
          {t.count !== undefined ? <span className="rounded-full bg-muted px-1.5 text-[10px] tabular-nums text-muted-foreground">{t.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function DemoNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-[11px] text-warning">
      <span className="rounded-sm border border-warning/40 px-1 text-[9px] font-semibold tracking-wider">DEMO</span>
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

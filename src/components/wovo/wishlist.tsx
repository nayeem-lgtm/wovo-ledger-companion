import { Download, Heading, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  addColumn,
  addRow,
  addSheet,
  deleteColumn,
  deleteRow,
  deleteSheet,
  isWishBook,
  MAX_COLUMNS,
  renameSheet,
  seedBook,
  setCell,
  setColumnName,
  toggleHeading,
  type WishBook,
  type WishKind,
} from "@/lib/wishlist";
import { cn } from "@/lib/utils";

import { PageHeader, Pill, downloadCsv } from "./ui";

const COPY: Record<WishKind, { eyebrow: string; title: string; subtitle: string }> = {
  affiliate: { eyebrow: "Affiliates", title: "Affiliate Wishlist", subtitle: "Offers the affiliate team wants to run. One tab per team member." },
  advertiser: { eyebrow: "Advertiser", title: "Advertiser Wishlist", subtitle: "Offers the advertiser team wants to win. One tab per team member." },
};

const cellCls = "block h-9 w-full bg-transparent px-3 text-sm outline-hidden focus:bg-primary/5 focus:ring-2 focus:ring-inset focus:ring-primary";
const gutterCls = "border-b border-r border-border bg-muted/50 text-center font-mono text-[10px] text-muted-foreground";
const iconBtn = "inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring";

export function WishlistSheet({ kind }: { kind: WishKind }) {
  const storageKey = `wovo-wishlist-v1-${kind}`;
  const [book, setBook] = useState<WishBook>(() => seedBook(kind));
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const focusNext = useRef<string | null>(null);

  // Saved sheets are read after mount so the server and browser render the same first page.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      const saved: unknown = raw ? JSON.parse(raw) : null;
      if (isWishBook(saved)) setBook(saved);
    } catch {
      // Unreadable saved data: keep the starter sheet.
    }
    setLoaded(true);
  }, [storageKey]);
  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(book));
    } catch {
      // Storage unavailable: edits last for this visit only.
    }
  }, [book, loaded, storageKey]);
  useEffect(() => {
    if (!focusNext.current) return;
    tableRef.current?.querySelector<HTMLInputElement>(`[data-cell="${focusNext.current}"]`)?.focus();
    focusNext.current = null;
  });

  const sheet = book.sheets.find((s) => s.id === activeId) ?? book.sheets[0];
  if (!sheet) return null;
  const c = COPY[kind];
  const filled = sheet.rows.filter((r) => !r.heading && r.cells.some((v) => v.trim())).length;

  const move = (e: KeyboardEvent<HTMLInputElement>, r: number, col: number) => {
    const dir = e.key === "Enter" || e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const target = r + dir;
    if (target < -1) return;
    if (target >= sheet.rows.length) {
      if (e.key !== "Enter") return;
      setBook((b) => addRow(b, sheet.id, sheet.rows.length - 1));
    }
    focusNext.current = `${target}-${col}`;
    tableRef.current?.querySelector<HTMLInputElement>(`[data-cell="${target}-${col}"]`)?.focus();
  };

  return (
    <div>
      <PageHeader
        eyebrow={c.eyebrow}
        title={c.title}
        subtitle={`${c.subtitle} Click any cell to edit it.`}
        actions={
          <>
            <Pill tone="neutral">Demo · saved in this browser</Pill>
            <Button variant="outline" size="sm" className="border-border bg-transparent" onClick={() => downloadCsv(`${kind}-wishlist-${sheet.name}.csv`, [sheet.columns, ...sheet.rows.map((r) => r.cells)])}>
              <Download strokeWidth={1.5} /> Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-border bg-transparent"
              onClick={() => {
                if (!window.confirm("Reset this wishlist to the starter example? All your edits in every tab will be removed.")) return;
                setBook(seedBook(kind));
                setActiveId(null);
                toast.success("Wishlist reset");
              }}
            >
              <RotateCcw strokeWidth={1.5} /> Reset
            </Button>
          </>
        }
      />

      <section className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
          <Button size="sm" onClick={() => { focusNext.current = `${sheet.rows.length}-0`; setBook((b) => addRow(b, sheet.id, sheet.rows.length - 1)); }}>
            <Plus strokeWidth={1.5} /> Add row
          </Button>
          <Button variant="outline" size="sm" className="border-border bg-transparent" disabled={sheet.columns.length >= MAX_COLUMNS} onClick={() => setBook((b) => addColumn(b, sheet.id))}>
            <Plus strokeWidth={1.5} /> Add column
          </Button>
          <span className="ml-auto font-mono text-xs text-muted-foreground">{filled} offers · {sheet.columns.length} columns</span>
        </div>

        <div className="overflow-x-auto">
          <table ref={tableRef} className="w-full border-collapse" style={{ minWidth: 48 + sheet.columns.length * 220 + 72 }}>
            <thead>
              <tr>
                <th className={cn(gutterCls, "w-12")} aria-label="Row number" />
                {sheet.columns.map((_, i) => (
                  <th key={i} className={cn(gutterCls, "h-7 min-w-[220px] px-2")}>
                    <span className="flex items-center justify-between">
                      <span className="w-6" />
                      {String.fromCharCode(65 + i)}
                      <button type="button" className={iconBtn} disabled={sheet.columns.length <= 1} aria-label={`Delete column ${String.fromCharCode(65 + i)}`} title="Delete column" onClick={() => setBook((b) => deleteColumn(b, sheet.id, i))}>
                        <X className="size-3" strokeWidth={1.5} />
                      </button>
                    </span>
                  </th>
                ))}
                <th className={cn(gutterCls, "w-[72px] border-r-0")} aria-label="Row actions" />
              </tr>
              <tr>
                <td className={gutterCls}>1</td>
                {sheet.columns.map((name, i) => (
                  <td key={i} className="border-b border-r border-border p-0">
                    <input data-cell={`-1-${i}`} aria-label={`Column ${String.fromCharCode(65 + i)} name`} value={name} onChange={(e) => setBook((b) => setColumnName(b, sheet.id, i, e.target.value))} onKeyDown={(e) => move(e, -1, i)} className={cn(cellCls, "font-semibold")} />
                  </td>
                ))}
                <td className="border-b border-border" />
              </tr>
            </thead>
            <tbody>
              {sheet.rows.map((row, r) => (
                <tr key={row.id} className={cn("group", row.heading && "bg-muted/40")}>
                  <td className={gutterCls}>{r + 2}</td>
                  {row.cells.map((v, i) => (
                    <td key={i} className="border-b border-r border-border p-0">
                      <input
                        data-cell={`${r}-${i}`}
                        aria-label={`${sheet.columns[i] || `Column ${String.fromCharCode(65 + i)}`}, row ${r + 2}`}
                        value={v}
                        onChange={(e) => setBook((b) => setCell(b, sheet.id, row.id, i, e.target.value))}
                        onKeyDown={(e) => move(e, r, i)}
                        className={cn(cellCls, row.heading && "font-semibold")}
                      />
                    </td>
                  ))}
                  <td className="border-b border-border px-2">
                    <span className="flex items-center justify-end gap-1">
                      <button type="button" className={cn(iconBtn, row.heading && "text-primary")} aria-pressed={row.heading} aria-label={`Category heading, row ${r + 2}`} title="Mark as category heading" onClick={() => setBook((b) => toggleHeading(b, sheet.id, row.id))}>
                        <Heading className="size-3.5" strokeWidth={1.5} />
                      </button>
                      <button type="button" className={cn(iconBtn, "hover:text-destructive")} aria-label={`Delete row ${r + 2}`} title="Delete row" onClick={() => setBook((b) => deleteRow(b, sheet.id, row.id))}>
                        <Trash2 className="size-3.5" strokeWidth={1.5} />
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {sheet.rows.length === 0 ? <p className="px-4 py-6 text-sm text-muted-foreground">This tab is empty. Use “Add row” to start.</p> : null}

        <div className="flex items-center gap-1 overflow-x-auto border-t border-border bg-muted/40 px-2 py-1.5" role="tablist" aria-label="Wishlist tabs">
          {book.sheets.map((s) => {
            const active = s.id === sheet.id;
            return renaming === s.id ? (
              <input
                key={s.id}
                autoFocus
                aria-label="Tab name"
                defaultValue={s.name}
                onBlur={(e) => { setBook((b) => renameSheet(b, s.id, e.target.value.trim() || s.name)); setRenaming(null); }}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur(); }}
                className="h-8 w-28 rounded-md border border-primary bg-background px-2 text-sm outline-hidden"
              />
            ) : (
              <span key={s.id} className={cn("flex h-8 shrink-0 items-center rounded-md text-sm", active ? "bg-card font-medium text-foreground ring-1 ring-border" : "text-muted-foreground hover:bg-card/60 hover:text-foreground")}>
                <button type="button" role="tab" aria-selected={active} title={active ? "Double-click to rename" : undefined} onClick={() => setActiveId(s.id)} onDoubleClick={() => setRenaming(s.id)} className="h-8 rounded-md px-3 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring">
                  {s.name}
                </button>
                {active && book.sheets.length > 1 ? (
                  <button
                    type="button"
                    className={cn(iconBtn, "mr-1")}
                    aria-label={`Delete tab ${s.name}`}
                    title="Delete tab"
                    onClick={() => {
                      if (!window.confirm(`Delete the tab “${s.name}” and everything in it?`)) return;
                      setBook((b) => deleteSheet(b, s.id));
                      setActiveId(null);
                    }}
                  >
                    <X className="size-3" strokeWidth={1.5} />
                  </button>
                ) : null}
              </span>
            );
          })}
          <button
            type="button"
            className={cn(iconBtn, "size-8 shrink-0")}
            aria-label="Add tab"
            title="Add tab"
            onClick={() => {
              const id = `w${book.nextId}`;
              setBook((b) => addSheet(b, `Sheet ${b.sheets.length + 1}`));
              setActiveId(id);
              setRenaming(id);
            }}
          >
            <Plus className="size-4" strokeWidth={1.5} />
          </button>
        </div>
      </section>
      <p className="mt-3 text-xs text-muted-foreground">Enter moves down and adds a row at the end. Double-click a tab to rename it. Example rows are fictional.</p>
    </div>
  );
}

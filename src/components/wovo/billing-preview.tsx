import { PlayCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NETWORKS, NETWORK_IDS } from "@/lib/acct/data";
import { fmtDate, fmtMoney, fmtRange, isValidDate } from "@/lib/acct/dates";
import { previewRows } from "@/lib/acct/engine";
import { useDemo } from "@/lib/acct/store";
import type { PreviewRow, Side } from "@/lib/acct/types";
import { cn } from "@/lib/utils";

import { DocLink } from "./docs";
import { DemoNote, Help, Pick, Pill, inputCls, labelCls } from "./ui";

export function PreviewStatus({ row }: { row: PreviewRow }) {
  if (row.status === "ready") return <Pill tone="success">Ready · closed</Pill>;
  if (row.status === "open") return <Pill tone="info">Open · closes {fmtDate(row.close)}</Pill>;
  if (row.status === "generated") return <Pill>Already generated</Pill>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Pill tone={row.reasonCode === "hold" ? "danger" : "warning"}>{row.reasonCode === "terms" ? "Needs terms" : "Skipped"}</Pill>
    </span>
  );
}

export function RunPreviewButton({ side, variant = "default" }: { side?: Side; variant?: "default" | "outline" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant={variant} className={variant === "outline" ? "border-border bg-transparent" : undefined} onClick={() => setOpen(true)}>
        <PlayCircle strokeWidth={1.5} /> Run billing preview
      </Button>
      {open ? <BillingPreviewDialog {...(side ? { side } : {})} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

export function BillingPreviewDialog({ side, onClose }: { side?: Side; onClose: () => void }) {
  const { state, actions, can } = useDemo();
  const rows = useMemo(() => previewRows(state), [state]);
  const [sideFilter, setSideFilter] = useState<string>(side ?? "all");
  const [period, setPeriod] = useState("all");
  const [status, setStatus] = useState("actionable");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState(false);

  const periods = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of rows) if (r.start && r.end) m.set(`${r.start}|${r.end}`, fmtRange(r.start, r.end));
    return [...m.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [rows]);

  const visible = rows.filter(
    (r) =>
      (sideFilter === "all" || r.side === sideFilter) &&
      (period === "all" || `${r.start}|${r.end}` === period) &&
      (status === "all" || (status === "actionable" ? r.status !== "open" && !(r.status === "generated" && period === "all" && r.end !== null && r.end < "2026-12-21") : r.status === status)),
  );
  const selectable = visible.filter((r) => r.status === "ready" || r.status === "generated");
  const chosen = rows.filter((r) => selected.has(r.key));
  const toggle = (key: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });

  const run = () => {
    const res = actions.generateDrafts(chosen.map((r) => r.key));
    if (res.created.length) {
      toast.success(`${res.created.length} draft${res.created.length > 1 ? "s" : ""} generated`, {
        description: `${res.created.join(", ")}${res.existing.length ? ` · ${res.existing.length} already generated, skipped` : ""}. Nothing was sent or paid.`,
      });
    } else if (res.existing.length) {
      toast.info("Already generated", { description: `${res.existing.join(", ")} exist for these periods. The idempotency key matched, so no duplicate was created.` });
    } else {
      toast.info("Nothing to generate for the selection");
    }
    setSelected(new Set());
    setConfirm(false);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[94vh] max-w-[1180px] flex-col gap-0 overflow-hidden border-border bg-card p-0">
        <DialogHeader className="border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <DialogTitle className="text-base">Billing preview</DialogTitle>
            <Pill tone="warning">Simulation</Pill>
            <Help title="How the preview works">
              <p>Periods follow each partner's billing cycle. A period is <strong>ready</strong> only after it has closed (period end + 1 day at the cutoff). Open periods are shown but cannot be generated.</p>
              <p>Buyer rows use gross billable approved revenue. Publisher rows use the approved publisher payout only. Events are counted once per unique event ID, even when two linked networks report them.</p>
              <p>Reversals appear as adjustments. Held and disputed amounts are excluded and flagged. Tax is added separately in the partner's currency.</p>
              <p>One draft per key: entity + partner + side + period start/end + currency. Generating the same key again creates nothing.</p>
            </Help>
          </div>
          <DialogDescription className="text-xs">Choose the as-of date and period, review each row, then generate drafts. Drafts are never sent and no money moves.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-end gap-3 border-b border-border px-5 py-3">
          <label className="block">
            <span className={`${labelCls} mb-1 block`}>As-of date</span>
            <input type="date" aria-label="Preview as-of date" className={cn(inputCls, "w-[140px]")} min="2026-12-01" max="2027-03-31" value={state.asOf} onChange={(e) => isValidDate(e.target.value) && e.target.value >= "2026-12-01" && e.target.value <= "2027-03-31" && actions.setAsOf(e.target.value)} />
          </label>
          <label className="block w-[220px]">
            <span className={`${labelCls} mb-1 block`}>Period</span>
            <Pick label="Period" value={period} onChange={setPeriod} options={[{ value: "all", label: "All periods" }, ...periods.map(([v, l]) => ({ value: v, label: l }))]} />
          </label>
          <label className="block w-[170px]">
            <span className={`${labelCls} mb-1 block`}>Side</span>
            <Pick label="Side" value={sideFilter} onChange={setSideFilter} options={[{ value: "all", label: "Publishers and buyers" }, { value: "AP", label: "Publisher payables" }, { value: "AR", label: "Buyer receivables" }]} />
          </label>
          <label className="block w-[190px]">
            <span className={`${labelCls} mb-1 block`}>Show</span>
            <Pick label="Row status" value={status} onChange={setStatus} options={[{ value: "actionable", label: "Ready, skipped and recent" }, { value: "all", label: "All rows" }, { value: "ready", label: "Ready only" }, { value: "open", label: "Open periods" }, { value: "generated", label: "Already generated" }, { value: "skipped", label: "Skipped" }]} />
          </label>
          <div className="ml-auto text-[11px] text-muted-foreground">
            <div className={labelCls}>Source freshness · cutoff {String(state.settings.cutoffHour).padStart(2, "0")}:00 {state.settings.timezone}</div>
            <div className="mt-1 flex flex-wrap gap-x-3">
              {NETWORK_IDS.map((n) => (
                <span key={n} className={state.sync[n].stale ? "text-warning" : ""}>
                  {NETWORKS[n].name}: {state.sync[n].stale ? `stale since ${fmtDate(state.sync[n].lastSync)}` : `${fmtDate(state.asOf)} 06:00`}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full min-w-[1080px] border-collapse text-xs">
            <thead className="sticky top-0 bg-card">
              <tr className="border-b border-border text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                <th className="w-8 px-3 py-2">
                  <Checkbox
                    aria-label="Select all ready rows"
                    checked={selectable.length > 0 && selectable.every((r) => selected.has(r.key))}
                    onCheckedChange={(v) => setSelected(v === true ? new Set(selectable.map((r) => r.key)) : new Set())}
                  />
                </th>
                <th className="px-2 py-2 font-medium">Partner</th>
                <th className="px-2 py-2 font-medium">Service period</th>
                <th className="px-2 py-2 text-right font-medium">Source</th>
                <th className="px-2 py-2 text-right font-medium">Adjust.</th>
                <th className="px-2 py-2 text-right font-medium">Held</th>
                <th className="px-2 py-2 text-right font-medium">Net + tax</th>
                <th className="px-2 py-2 font-medium">Term</th>
                <th className="px-2 py-2 font-medium">Issue</th>
                <th className="px-2 py-2 font-medium">Due</th>
                <th className="px-2 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => {
                const can_select = r.status === "ready" || r.status === "generated";
                return (
                  <tr key={r.key} className="border-b border-border/60">
                    <td className="px-3 py-2">
                      <Checkbox aria-label={`Select ${r.partnerName} ${fmtRange(r.start, r.end)}`} disabled={!can_select} checked={selected.has(r.key)} onCheckedChange={() => toggle(r.key)} />
                    </td>
                    <td className="px-2 py-2">
                      <div className="font-medium">{r.partnerName}</div>
                      <div className="text-[11px] text-muted-foreground">{r.side === "AP" ? "Publisher · payout" : "Buyer · revenue"} · {r.currency}</div>
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 tabular-nums">
                      {fmtRange(r.start, r.end)}
                      {r.clipped ? <div className="text-[11px] text-muted-foreground">cut at terms change</div> : null}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      {fmtMoney(r.gross, r.currency)}
                      {r.duplicates ? <div className="text-[11px] text-muted-foreground">{r.duplicates} duplicate ID removed</div> : null}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">{fmtMoney(r.adjustments, r.currency)}</td>
                    <td className={cn("px-2 py-2 text-right tabular-nums", r.held > 0 && "text-warning")}>{fmtMoney(r.held, r.currency)}</td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      <span className="font-medium">{fmtMoney(r.total, r.currency)}</span>
                      {r.tax ? <div className="text-[11px] text-muted-foreground">incl. tax {fmtMoney(r.tax, r.currency)}</div> : null}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2">{r.terms ? r.termsLabel : <Pill tone="warning">Needs terms</Pill>}</td>
                    <td className="whitespace-nowrap px-2 py-2 tabular-nums">{fmtDate(r.issue)}</td>
                    <td className="whitespace-nowrap px-2 py-2 tabular-nums">{fmtDate(r.due)}</td>
                    <td className="px-2 py-2">
                      <PreviewStatus row={r} />
                      {r.reason ? <div className="mt-0.5 max-w-[220px] text-[11px] text-muted-foreground">{r.reason}</div> : null}
                      {r.docId ? (
                        <div className="mt-0.5 text-[11px]">
                          <DocLink doc={{ id: r.docId, side: r.side }} className="text-primary">
                            {state.docs.find((d) => d.id === r.docId)?.number ?? "View"}
                          </DocLink>
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {visible.length === 0 ? <div className="px-4 py-10 text-center text-xs text-muted-foreground">No rows for these filters.</div> : null}
        </div>

        {confirm ? (
          <div className="border-t border-border bg-background px-5 py-3">
            <div className="text-xs font-medium">Confirm: generate {chosen.filter((r) => r.status === "ready").length} draft(s)</div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {chosen.filter((r) => r.status === "ready").length} new draft(s) worth {fmtMoney(chosen.filter((r) => r.status === "ready" && r.currency === "USD").reduce((s, r) => s + r.total, 0))} (USD rows){chosen.some((r) => r.status === "generated") ? `; ${chosen.filter((r) => r.status === "generated").length} selected period(s) already have a document and will be skipped` : ""}. Drafts wait for review. No invoice is sent and no payout is made.
            </p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" onClick={run}>Confirm and generate drafts</Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>Back</Button>
            </div>
          </div>
        ) : null}

        <DialogFooter className="items-center gap-2 border-t border-border px-5 py-3 sm:justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <DemoNote>Simulated run on fictional data.</DemoNote>
            <Button
              size="xs"
              variant="outline"
              className="border-border bg-transparent"
              disabled={!can.edit}
              onClick={() => {
                const n = actions.simulateLateData();
                if (n) toast.info(`Late source change imported for ${n}`, { description: "Open the document to see the adjustment review." });
                else toast.info("Generate a draft first, then simulate a late change.");
              }}
            >
              Simulate late data change
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-muted-foreground">{selected.size} selected</span>
            <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
            <Button size="sm" disabled={selected.size === 0 || !can.edit || confirm} title={can.edit ? undefined : can.reason} onClick={() => setConfirm(true)}>
              Generate drafts
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

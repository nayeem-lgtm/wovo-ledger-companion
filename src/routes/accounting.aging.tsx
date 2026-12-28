import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DocLink, PartnerLink } from "@/components/wovo/docs";
import { DocStatus, Empty, PageHeader, Panel, TabBar, labelCls } from "@/components/wovo/ui";
import { fmtDate, fmtMoney } from "@/lib/acct/dates";
import { BUCKETS, agingItems, entityName, findPartner, type Bucket } from "@/lib/acct/engine";
import { pageHead } from "@/lib/acct/head";
import { parseSearch } from "@/lib/acct/search";
import { useDemo } from "@/lib/acct/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/accounting/aging")({
  validateSearch: parseSearch,
  head: () => pageHead("Aging & Collections", "Receivable and payable aging by days past due with drilldowns, on fictional demo data."),
  component: Aging,
});

function Aging() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { state, actions, can } = useDemo();
  const side = search.tab === "ap" ? "AP" : "AR";
  const bucket = BUCKETS.find((b) => b === search.bucket) ?? null;
  const [open, setOpen] = useState<string | null>(null);
  const set = (patch: { tab?: string | undefined; bucket?: string | undefined }) => void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  const items = useMemo(() => agingItems(state, side), [state, side]);
  const totals = BUCKETS.map((b) => ({ bucket: b, total: items.filter((i) => i.bucket === b).reduce((t, i) => t + i.base, 0), count: items.filter((i) => i.bucket === b).length }));
  const shown = bucket ? items.filter((i) => i.bucket === bucket) : items;
  const byPartner = useMemo(() => {
    const m = new Map<string, typeof items>();
    for (const i of shown) {
      const l = m.get(i.doc.partnerId);
      if (l) l.push(i);
      else m.set(i.doc.partnerId, [i]);
    }
    return [...m.entries()].map(([id, list]) => ({ id, list, total: list.reduce((t, i) => t + i.view.balance, 0), currency: list[0]?.doc.currency ?? "USD" })).sort((a, b) => b.total - a.total);
  }, [shown]);
  const groups = useMemo(() => {
    const m = new Map<string, { entity: string; currency: string; sums: Record<Bucket, number>; total: number }>();
    for (const i of items) {
      const k = `${i.doc.entityId}|${i.doc.currency}`;
      const g = m.get(k) ?? { entity: i.doc.entityId, currency: i.doc.currency, sums: { Current: 0, "0–30": 0, "31–60": 0, "61–90": 0, "90+": 0 }, total: 0 };
      g.sums[i.bucket] += i.view.balance;
      g.total += i.view.balance;
      m.set(k, g);
    }
    return [...m.values()];
  }, [items]);

  return (
    <div>
      <PageHeader title="Aging & Collections" subtitle={`Open balances by days past due as of ${fmtDate(state.asOf)}. Current is shown separately from past-due buckets.`} />
      <Panel bodyClassName="p-0">
        <div className="px-4 pt-4">
          <TabBar value={side === "AR" ? "ar" : "ap"} onChange={(v) => { setOpen(null); set({ tab: v, bucket: undefined }); }} tabs={[{ value: "ar", label: "AR · buyers" }, { value: "ap", label: "AP · publishers" }]} />
        </div>
        <div className="grid grid-cols-2 gap-2 border-b border-border p-4 md:grid-cols-5">
          {totals.map((t) => (
            <button
              key={t.bucket}
              type="button"
              aria-pressed={bucket === t.bucket}
              onClick={() => set({ bucket: bucket === t.bucket ? undefined : t.bucket })}
              className={cn("rounded-md border px-3 py-2 text-left focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring", bucket === t.bucket ? "border-primary bg-primary/10" : "border-border bg-background hover:bg-accent/50")}
            >
              <div className={labelCls}>{t.bucket === "Current" ? "Current · not due" : `${t.bucket} days past due`}</div>
              <div className={cn("mt-0.5 text-sm font-semibold tabular-nums", t.bucket !== "Current" && t.bucket !== "0–30" && t.total > 0 && "text-destructive")}>{fmtMoney(t.total)}</div>
              <div className="text-xs text-muted-foreground">{t.count} document(s) · USD equiv.</div>
            </button>
          ))}
        </div>
        {byPartner.length === 0 ? <Empty>No open balance{bucket ? " in this bucket" : ""}.</Empty> : null}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-[10px] font-mono uppercase tracking-[0.1em] text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">{side === "AR" ? "Buyer" : "Publisher"}</th>
                {BUCKETS.map((b) => <th key={b} className="px-3 py-2 text-right font-medium">{b}</th>)}
                <th className="px-3 py-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {byPartner.map((g) => {
                const partner = findPartner(state, g.id);
                const isOpen = open === g.id;
                return (
                  <Fragment key={g.id}>
                    <tr className="border-b border-border/60 hover:bg-accent/50">
                      <td className="px-3 py-2">
                        <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : g.id)} className="inline-flex items-center gap-1.5 rounded-sm font-medium focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring">
                          {isOpen ? <ChevronDown className="size-3.5" strokeWidth={1.5} /> : <ChevronRight className="size-3.5" strokeWidth={1.5} />}
                          {partner?.name ?? g.id}
                        </button>
                      </td>
                      {BUCKETS.map((b) => {
                        const v = g.list.filter((i) => i.bucket === b).reduce((t, i) => t + i.view.balance, 0);
                        return <td key={b} className={cn("px-3 py-2 text-right tabular-nums", v === 0 && "text-muted-foreground")}>{v ? fmtMoney(v, g.currency) : "—"}</td>;
                      })}
                      <td className="px-3 py-2 text-right font-medium tabular-nums">{fmtMoney(g.total, g.currency)}</td>
                    </tr>
                    {isOpen ? (
                      <tr className="border-b border-border/60 bg-background">
                        <td colSpan={7} className="px-8 py-2">
                          <ul>
                            {g.list.map((i) => (
                              <li key={i.doc.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 py-1.5 last:border-0">
                                <span className="flex flex-wrap items-center gap-2">
                                  <DocLink doc={i.doc}>{i.doc.number}</DocLink>
                                  <span className="text-muted-foreground">Due {fmtDate(i.doc.dueDate)} · {i.view.daysPastDue > 0 ? `${i.view.daysPastDue} days past due` : "not due"}</span>
                                  <DocStatus view={i.view} />
                                </span>
                                <span className="flex items-center gap-2">
                                  <span className="tabular-nums">{fmtMoney(i.view.balance, i.doc.currency)}</span>
                                  {side === "AR" && i.view.overdue ? (
                                    <Button size="xs" variant="outline" className="border-border bg-transparent" disabled={!can.edit} onClick={() => { actions.logFollowUp(i.doc.id, "Collection follow-up logged (no message sent – demo)"); toast.success(`Follow-up logged on ${i.doc.number}`, { description: "Nothing was sent to the buyer." }); }}>
                                      Log follow-up
                                    </Button>
                                  ) : null}
                                  {partner ? <PartnerLink id={partner.id} kind={partner.kind} className="text-primary">Profile</PartnerLink> : null}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Totals by legal entity and currency" className="mt-6" bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b border-border text-[10px] font-mono uppercase tracking-[0.1em] text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">Entity</th>
                <th className="px-3 py-2 text-left font-medium">Currency</th>
                {BUCKETS.map((b) => <th key={b} className="px-3 py-2 text-right font-medium">{b}</th>)}
                <th className="px-3 py-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.entity + g.currency} className="border-b border-border/60 last:border-0">
                  <td className="px-3 py-2">{entityName(state, g.entity)}</td>
                  <td className="px-3 py-2">{g.currency}</td>
                  {BUCKETS.map((b) => <td key={b} className="px-3 py-2 text-right">{fmtMoney(g.sums[b], g.currency)}</td>)}
                  <td className="px-3 py-2 text-right font-medium">{fmtMoney(g.total, g.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {groups.length === 0 ? <Empty>No open balances.</Empty> : null}
      </Panel>
    </div>
  );
}

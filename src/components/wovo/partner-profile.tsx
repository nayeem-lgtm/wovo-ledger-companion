import { Link2, Send } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { NETWORKS } from "@/lib/acct/data";
import { fmtDate, fmtMoney, fmtRange, round2 } from "@/lib/acct/dates";
import { currentCycle, docView, memosFor, outstanding, partnerStats, previewRows } from "@/lib/acct/engine";
import { useDemo } from "@/lib/acct/store";
import type { Partner } from "@/lib/acct/types";
import { cn } from "@/lib/utils";

import { PreviewStatus } from "./billing-preview";
import { DocLink } from "./docs";
import { NeedsTerms } from "./terms";
import { DocStatus, Empty, KV, Kpi, Panel, Pill, inputCls, labelCls } from "./ui";

export function Metrics({ partner }: { partner: Partner }) {
  const { state } = useDemo();
  const s = useMemo(() => partnerStats(state, partner, 30), [state, partner]);
  const isPub = partner.kind === "publisher";
  const total = isPub ? partner.revenueTotal + s.revenue : null;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <Kpi label="Revenue / 30d" value={fmtMoney(s.revenue)} />
      <Kpi label={isPub ? "Payout / 30d" : "Publisher cost / 30d"} value={fmtMoney(s.payout)} />
      <Kpi label="Profit / 30d" value={fmtMoney(s.profit)} tone="success" />
      {partner.kind === "publisher" ? (
        <>
          <Kpi label="Revenue total" value={fmtMoney(total ?? 0)} />
          <Kpi label="Conversion rate" value={`${partner.convRate.toFixed(1)}%`} />
          <Kpi label="Performance score" value={String(partner.score)} sub="out of 100" />
        </>
      ) : (
        <>
          <Kpi label="Margin / 30d" value={s.revenue ? `${((s.profit / s.revenue) * 100).toFixed(1)}%` : "—"} />
          <Kpi label="Credit limit" value={fmtMoney(partner.creditLimit, partner.terms?.currency ?? "USD")} />
          <Kpi label={partner.billingType === "prepaid" ? "Prepaid balance" : "Outstanding"} value={partner.billingType === "prepaid" ? fmtMoney(partner.prepaidBalance) : fmtMoney(outstanding(state, partner.id).balance, outstanding(state, partner.id).currency)} />
        </>
      )}
    </div>
  );
}

export function LinkedNetworks({ partner }: { partner: Partner }) {
  const { state, actions, can } = useDemo();
  return (
    <Panel title="Linked networks">
      <ul className="space-y-2">
        {partner.networks.map((n) => (
          <li key={n.network} className="flex items-center justify-between gap-2 text-xs">
            <span className="flex min-w-0 items-center gap-2">
              <Link2 className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={1.5} />
              <span className="font-medium">{NETWORKS[n.network].name}</span>
              <span className="truncate text-muted-foreground">{n.externalId}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {state.sync[n.network].stale ? <Pill tone="warning">Stale sync</Pill> : null}
              {n.mapped ? (
                <Pill tone="success">Mapped</Pill>
              ) : (
                <>
                  <Pill tone="warning">Unresolved</Pill>
                  {partner.kind === "publisher" ? (
                    <Button size="xs" variant="outline" className="border-border bg-transparent" disabled={!can.edit} onClick={() => { actions.resolveMapping(partner.id, n.network); toast.success("Mapping resolved (simulated)"); }}>
                      Map ID
                    </Button>
                  ) : null}
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function NotesPanel({ partner, embedded }: { partner: Partner; embedded?: boolean }) {
  const { actions, can } = useDemo();
  const [text, setText] = useState("");
  const timeline = [...partner.notes.map((n) => ({ ...n, kind: "Note" })), ...partner.termsAudit.map((n) => ({ ...n, kind: "Terms" }))].sort((a, b) => (a.at < b.at ? 1 : -1));
  const body = (
    <>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = text.trim();
          if (v.length < 2) return;
          actions.addNote(partner.id, v.slice(0, 400));
          setText("");
        }}
      >
        <input aria-label="Add a note" placeholder="Add a note…" className={inputCls} value={text} maxLength={400} onChange={(e) => setText(e.target.value)} disabled={!can.edit} />
        <Button size="sm" type="submit" disabled={!can.edit || text.trim().length < 2} aria-label="Save note">
          <Send strokeWidth={1.5} />
        </Button>
      </form>
      {timeline.length === 0 ? <Empty>No notes yet.</Empty> : null}
      <ul className="mt-3 space-y-2.5">
        {timeline.map((n, i) => (
          <li key={i} className="border-l border-border pl-3 text-xs">
            <div className="text-[11px] text-muted-foreground">{n.at} · {n.by} · {n.kind}</div>
            {n.text}
          </li>
        ))}
      </ul>
    </>
  );
  return embedded ? body : <Panel title="Notes & timeline">{body}</Panel>;
}

export function FinanceTab({ partner }: { partner: Partner }) {
  const { state } = useDemo();
  const isPub = partner.kind === "publisher";
  const cycle = useMemo(() => currentCycle(state, partner), [state, partner]);
  const out = useMemo(() => outstanding(state, partner.id), [state, partner.id]);
  const docs = useMemo(() => state.docs.filter((d) => d.partnerId === partner.id).map((doc) => ({ doc, view: docView(state, doc) })).sort((a, b) => (a.doc.issueDate < b.doc.issueDate ? 1 : -1)), [state, partner.id]);
  const queue = useMemo(() => previewRows(state).filter((r) => r.partnerId === partner.id && r.status !== "generated"), [state, partner.id]);

  const ledger = useMemo(() => {
    const rows: { date: string; ref: string; docId: string; text: string; amount: number; currency: string }[] = [];
    for (const { doc } of docs) {
      if (doc.status !== "issued") continue;
      rows.push({ date: doc.issueDate, ref: doc.number, docId: doc.id, text: isPub ? "Bill approved" : "Invoice issued", amount: doc.total, currency: doc.currency });
      for (const p of doc.payments) rows.push({ date: p.date, ref: doc.number, docId: doc.id, text: `Payment (simulated) · ${p.reference}`, amount: -p.amount, currency: doc.currency });
      for (const m of memosFor(state, doc.id)) rows.push({ date: m.date, ref: doc.number, docId: doc.id, text: `${m.kind === "credit" ? "Credit" : "Debit"} memo ${m.number}`, amount: m.kind === "credit" ? -m.amount : m.amount, currency: doc.currency });
    }
    rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : b.amount - a.amount));
    let running = 0;
    return rows.map((r) => ({ ...r, balance: (running = round2(running + r.amount)) })).reverse();
  }, [docs, state, isPub]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-md border border-border bg-background p-3">
          <div className={`${labelCls} mb-1`}>Current cycle</div>
          {!partner.terms || !cycle ? (
            <div className="space-y-1.5">
              <NeedsTerms />
              <p className="text-xs text-muted-foreground">No cycle can be calculated. Generation is skipped until payment terms are set on this profile.</p>
            </div>
          ) : (
            <>
              <KV k="Service period">{fmtRange(cycle.period.start, cycle.period.end)}</KV>
              <KV k={isPub ? "Approved payout to date" : "Approved revenue to date"}>{fmtMoney(cycle.rollup.net, cycle.period.terms.currency)}</KV>
              <KV k="Held / disputed (excluded)"><span className={cycle.rollup.held ? "text-warning" : ""}>{fmtMoney(cycle.rollup.held, cycle.period.terms.currency)}</span></KV>
              <KV k="Closes">{fmtDate(cycle.period.close)}</KV>
              <KV k={isPub ? "Bill date" : "Invoice date"}>{fmtDate(cycle.period.issue)}</KV>
              <KV k="Due">{fmtDate(cycle.period.due)}</KV>
            </>
          )}
        </div>
        <div className="rounded-md border border-border bg-background p-3">
          <div className={`${labelCls} mb-1`}>Outstanding</div>
          <div className={cn("text-lg font-semibold tabular-nums", out.overdue > 0 && "text-destructive")}>{fmtMoney(out.balance, out.currency)}</div>
          <KV k="Of which overdue">{fmtMoney(out.overdue, out.currency)}</KV>
          <KV k="Open documents">{docs.filter((d) => d.doc.status === "issued" && d.view.balance > 0.004).length}</KV>
          <KV k="Awaiting review">{docs.filter((d) => d.doc.status === "draft" || d.doc.status === "pending_review").length}</KV>
        </div>
      </div>

      {queue.length ? (
        <div>
          <div className={`${labelCls} mb-1`}>Periods not yet generated</div>
          <ul>
            {queue.map((r) => (
              <li key={r.key} className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 py-1.5 text-xs last:border-0">
                <span className="tabular-nums">{fmtRange(r.start, r.end)} · {fmtMoney(r.total, r.currency)}</span>
                <span className="flex items-center gap-2"><span className="text-[11px] text-muted-foreground">{r.reason}</span><PreviewStatus row={r} /></span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div>
        <div className={`${labelCls} mb-1`}>{isPub ? "Generated payout history" : "Invoice history"}</div>
        {docs.length === 0 ? <Empty>No documents have been generated for this profile.</Empty> : null}
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <tbody>
              {docs.map(({ doc, view }) => (
                <tr key={doc.id} className="border-b border-border/60 last:border-0">
                  <td className="py-1.5 pr-2"><DocLink doc={doc}>{doc.number}</DocLink></td>
                  <td className="whitespace-nowrap py-1.5 pr-2 tabular-nums text-muted-foreground">{fmtRange(doc.periodStart, doc.periodEnd)}</td>
                  <td className="whitespace-nowrap py-1.5 pr-2 tabular-nums">Due {fmtDate(doc.dueDate)}</td>
                  <td className="py-1.5 pr-2"><DocStatus view={view} /></td>
                  <td className="py-1.5 text-right tabular-nums">{fmtMoney(doc.total, doc.currency)}</td>
                  <td className="py-1.5 pl-3 text-right tabular-nums text-muted-foreground">bal. {fmtMoney(view.balance, doc.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <div className={`${labelCls} mb-1`}>Ledger · {isPub ? "accounts payable" : "accounts receivable"}</div>
        {ledger.length === 0 ? <Empty>No posted entries yet.</Empty> : null}
        <div className="overflow-x-auto">
          <table className="w-full text-xs tabular-nums">
            <tbody>
              {ledger.map((r, i) => (
                <tr key={i} className="border-b border-border/60 last:border-0">
                  <td className="whitespace-nowrap py-1.5 pr-2 text-muted-foreground">{fmtDate(r.date)}</td>
                  <td className="py-1.5 pr-2"><DocLink doc={{ id: r.docId, side: isPub ? "AP" : "AR" }}>{r.ref}</DocLink></td>
                  <td className="py-1.5 pr-2">{r.text}</td>
                  <td className={cn("py-1.5 text-right", r.amount < 0 && "text-primary")}>{fmtMoney(r.amount, r.currency)}</td>
                  <td className="py-1.5 pl-3 text-right text-muted-foreground">{fmtMoney(r.balance, r.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

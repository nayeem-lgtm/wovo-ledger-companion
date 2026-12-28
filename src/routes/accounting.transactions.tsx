import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Trash2 } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DocLink } from "@/components/wovo/docs";
import { DemoNote, Empty, Field, Kpi, PageHeader, Panel, Pick, Pill, inputCls, labelCls } from "@/components/wovo/ui";
import { ACCOUNTS, accountName } from "@/lib/acct/data";
import { fmtDate, fmtMoney, isValidDate, round2 } from "@/lib/acct/dates";
import { buildJournal } from "@/lib/acct/engine";
import { pageHead } from "@/lib/acct/head";
import { useDemo } from "@/lib/acct/store";

export const Route = createFileRoute("/accounting/transactions")({
  head: () => pageHead("Transactions", "Conceptual double-entry ledger of the Accounting prototype, on fictional demo data."),
  component: Transactions,
});

function Transactions() {
  const { state, can } = useDemo();
  const journal = useMemo(() => buildJournal(state), [state]);
  const [account, setAccount] = useState("all");
  const [source, setSource] = useState("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const rows = journal.filter(
    (j) => (account === "all" || j.lines.some((l) => l.account === account)) && (source === "all" || j.source === source) && (!q || `${j.ref} ${j.memo}`.toLowerCase().includes(q.toLowerCase())),
  );
  const usd = rows.filter((j) => j.currency === "USD");
  const debit = usd.reduce((t, j) => t + j.lines.reduce((s, l) => s + l.debit, 0), 0);
  const credit = usd.reduce((t, j) => t + j.lines.reduce((s, l) => s + l.credit, 0), 0);

  return (
    <div>
      <PageHeader
        title="Transactions"
        subtitle="Conceptual double-entry ledger. Entries are derived from documents, simulated payments and memos."
        actions={
          <Button size="sm" disabled={!can.edit} title={can.edit ? undefined : can.reason} onClick={() => setOpen(true)}>
            <Plus strokeWidth={1.5} /> Manual entry
          </Button>
        }
      />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Entries shown" value={String(rows.length)} />
        <Kpi label="Debits · USD" value={fmtMoney(debit)} />
        <Kpi label="Credits · USD" value={fmtMoney(credit)} />
        <Kpi label="Difference" value={fmtMoney(round2(debit - credit))} sub="Debits always equal credits" tone="success" />
      </div>
      <Panel bodyClassName="p-0">
        <div className="grid grid-cols-2 gap-2 border-b border-border p-4 md:grid-cols-[minmax(0,320px)_220px_180px]">
          <div className="relative col-span-2 md:col-span-1">
            <Search className="pointer-events-none absolute left-2 top-2 size-3.5 text-muted-foreground" strokeWidth={1.5} />
            <input aria-label="Search entries" placeholder="Search reference or memo" className={`${inputCls} pl-7`} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Pick label="Account" value={account} onChange={setAccount} options={[{ value: "all", label: "All accounts" }, ...ACCOUNTS.map((a) => ({ value: a.code, label: `${a.code} · ${a.name}` }))]} />
          <Pick label="Source" value={source} onChange={setSource} options={[{ value: "all", label: "All sources" }, { value: "invoice", label: "Invoices" }, { value: "bill", label: "Bills" }, { value: "payment", label: "Payments" }, { value: "memo", label: "Memos" }, { value: "manual", label: "Manual" }]} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-[10px] font-mono uppercase tracking-[0.1em] text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">Date</th>
                <th className="px-3 py-2 text-left font-medium">Reference</th>
                <th className="px-3 py-2 text-left font-medium">Memo</th>
                <th className="px-3 py-2 text-left font-medium">Account</th>
                <th className="px-3 py-2 text-right font-medium">Debit</th>
                <th className="px-3 py-2 text-right font-medium">Credit</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 150).map((j) => (
                <Fragment key={j.id}>
                  {j.lines.map((l, i) => (
                    <tr key={j.id + i} className={i === 0 ? "border-t border-border/60" : ""}>
                      <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-muted-foreground">{i === 0 ? fmtDate(j.date) : ""}</td>
                      <td className="whitespace-nowrap px-3 py-1.5">
                        {i === 0 ? (j.docId ? <DocLink doc={{ id: j.docId, side: state.docs.find((d) => d.id === j.docId)?.side ?? "AR" }}>{j.ref}</DocLink> : <span className="font-medium">{j.ref}</span>) : ""}
                      </td>
                      <td className="px-3 py-1.5 text-muted-foreground">{i === 0 ? <span className="inline-flex items-center gap-1.5">{j.memo}{j.source === "manual" ? <Pill>Manual</Pill> : null}</span> : ""}</td>
                      <td className={l.credit > 0 ? "px-3 py-1.5 pl-7" : "px-3 py-1.5"}>{accountName(l.account)}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{l.debit ? fmtMoney(l.debit, j.currency) : ""}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{l.credit ? fmtMoney(l.credit, j.currency) : ""}</td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 ? <Empty>No entries match these filters.</Empty> : null}
      </Panel>
      {open ? <ManualEntry onClose={() => setOpen(false)} /> : null}
    </div>
  );
}

function ManualEntry({ onClose }: { onClose: () => void }) {
  const { state, actions } = useDemo();
  const [date, setDate] = useState(state.asOf);
  const [memo, setMemo] = useState("");
  const [lines, setLines] = useState([
    { account: "6100", debit: "", credit: "" },
    { account: "1000", debit: "", credit: "" },
  ]);
  const parsed = lines.map((l) => ({ account: l.account, debit: round2(Number(l.debit) || 0), credit: round2(Number(l.credit) || 0) }));
  const dr = round2(parsed.reduce((s, l) => s + l.debit, 0));
  const cr = round2(parsed.reduce((s, l) => s + l.credit, 0));
  const bad = lines.some((l) => (l.debit && !(Number(l.debit) > 0)) || (l.credit && !(Number(l.credit) > 0)) || (l.debit && l.credit) || (!l.debit && !l.credit));
  const error = !isValidDate(date) ? "Enter a valid date." : memo.trim().length < 3 ? "Enter a memo." : bad ? "Each line needs either a debit or a credit above 0." : dr !== cr ? `Entry is out of balance by ${fmtMoney(Math.abs(dr - cr))}.` : dr === 0 ? "Enter amounts." : null;
  const set = (i: number, patch: Partial<(typeof lines)[number]>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl border-border bg-card">
        <DialogHeader>
          <DialogTitle className="text-base">Manual journal entry</DialogTitle>
          <DialogDescription className="text-sm">Preview the entry, then post it to the demo ledger. Debits must equal credits.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-[160px_1fr] gap-3">
          <Field label="Date"><input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Memo"><input className={inputCls} value={memo} maxLength={120} onChange={(e) => setMemo(e.target.value)} /></Field>
        </div>
        <div>
          <div className={`${labelCls} mb-1.5`}>Lines · USD</div>
          <div className="space-y-1.5">
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-[1fr_110px_110px_28px] gap-1.5">
                <Pick label={`Line ${i + 1} account`} value={l.account} onChange={(v) => set(i, { account: v })} options={ACCOUNTS.map((a) => ({ value: a.code, label: `${a.code} · ${a.name}` }))} />
                <input aria-label={`Line ${i + 1} debit`} placeholder="Debit" inputMode="decimal" className={`${inputCls} text-right`} value={l.debit} onChange={(e) => set(i, { debit: e.target.value })} />
                <input aria-label={`Line ${i + 1} credit`} placeholder="Credit" inputMode="decimal" className={`${inputCls} text-right`} value={l.credit} onChange={(e) => set(i, { credit: e.target.value })} />
                <Button size="icon-xs" variant="ghost" className="mt-1" aria-label={`Remove line ${i + 1}`} disabled={lines.length <= 2} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}><Trash2 strokeWidth={1.5} /></Button>
              </div>
            ))}
          </div>
          <Button size="xs" variant="outline" className="mt-2 border-border bg-transparent" onClick={() => setLines((ls) => [...ls, { account: "6900", debit: "", credit: "" }])}><Plus strokeWidth={1.5} /> Add line</Button>
        </div>
        <div className="rounded-md border border-border bg-background p-3 text-sm">
          <div className={`${labelCls} mb-1`}>Preview</div>
          {parsed.filter((l) => l.debit || l.credit).map((l, i) => (
            <div key={i} className="flex justify-between tabular-nums">
              <span className={l.credit ? "pl-4" : ""}>{l.debit ? "Dr" : "Cr"} {accountName(l.account)}</span>
              <span>{fmtMoney(l.debit || l.credit)}</span>
            </div>
          ))}
          <div className="mt-1.5 flex justify-between border-t border-border pt-1.5 tabular-nums">
            <span className="text-muted-foreground">Debits {fmtMoney(dr)} · Credits {fmtMoney(cr)}</span>
            <span className={error ? "text-destructive" : "text-primary"}>{error ?? "Balanced"}</span>
          </div>
        </div>
        <DemoNote>Posts only to this demo ledger.</DemoNote>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" disabled={Boolean(error)} onClick={() => { actions.postManualJournal({ date, memo: memo.trim(), lines: parsed.filter((l) => l.debit || l.credit) }); toast.success("Manual entry posted to the demo ledger"); onClose(); }}>
            Post entry
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

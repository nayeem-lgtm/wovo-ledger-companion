import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DocLink } from "@/components/wovo/docs";
import { DataTable, DemoNote, Kpi, PageHeader, Panel, Pill, TabBar, type Column } from "@/components/wovo/ui";
import { fmtDate, fmtMoney } from "@/lib/acct/dates";
import { findPartner } from "@/lib/acct/engine";
import { pageHead } from "@/lib/acct/head";
import { useDemo } from "@/lib/acct/store";
import type { BankTxn } from "@/lib/acct/types";

export const Route = createFileRoute("/accounting/bank")({
  head: () => pageHead("Bank reconciliation", "Mock bank reconciliation of simulated payments, on fictional demo data."),
  component: Bank,
});

function Bank() {
  const { state, actions, can } = useDemo();
  const [tab, setTab] = useState<"unmatched" | "matched">("unmatched");
  const [review, setReview] = useState<BankTxn | null>(null);
  const done = (b: BankTxn) => Boolean(b.match || b.category);
  const unmatched = state.bank.filter((b) => !done(b));
  const matched = state.bank.filter(done);
  const accounts = state.settings.lists["bankAccounts"] ?? [];

  const cols: Column<BankTxn>[] = [
    { key: "date", header: "Date", sort: (b) => b.date, cell: (b) => <span className="whitespace-nowrap tabular-nums">{fmtDate(b.date)}</span> },
    { key: "desc", header: "Bank description", sort: (b) => b.description, cell: (b) => b.description },
    { key: "account", header: "Account", cell: (b) => <span className="text-muted-foreground">{b.accountId}</span> },
    { key: "amount", header: "Amount", align: "right", sort: (b) => b.amount, cell: (b) => <span className={b.amount > 0 ? "text-primary" : ""}>{fmtMoney(b.amount, b.currency)}</span> },
    {
      key: "match",
      header: "Matched to",
      cell: (b) => {
        if (b.category) return <Pill>{b.category}</Pill>;
        if (!b.match) return <Pill tone="warning">Unmatched</Pill>;
        const d = state.docs.find((x) => x.id === b.match?.docId);
        return d ? <span><DocLink doc={d}>{d.number}</DocLink> <span className="text-muted-foreground">· {findPartner(state, d.partnerId)?.name}</span></span> : "—";
      },
    },
    {
      key: "act",
      header: "",
      cell: (b) =>
        done(b) ? (
          <Button size="xs" variant="ghost" disabled={!can.edit} onClick={() => { actions.unmatchBank(b.id); toast.success("Bank line unmatched"); }}>Unmatch</Button>
        ) : (
          <Button size="xs" variant="outline" className="border-border bg-transparent" disabled={!can.edit} onClick={() => setReview(b)}>Review match</Button>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Bank reconciliation"
        subtitle="Mock bank feed. Lines are matched to simulated payments. No bank is connected."
        actions={
          <Button size="sm" variant="outline" className="border-border bg-transparent" disabled={!can.edit} onClick={() => { const n = actions.simulateBankFeed(); if (n) toast.success(`${n} bank line(s) imported (simulated)`); else toast.info("No new payments to import"); }}>
            Simulate bank feed
          </Button>
        }
      />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {accounts.map((a) => (
          <Kpi key={a["name"]} label={a["name"] ?? ""} value={`${a["bank"]} ${a["number"]}`} sub={`${a["currency"]} · fictional account`} />
        ))}
        <Kpi label="Unmatched lines" value={String(unmatched.length)} {...(unmatched.length ? { tone: "warning" as const } : {})} />
        <Kpi label="Matched lines" value={String(matched.length)} tone="success" />
      </div>
      <Panel bodyClassName="p-0">
        <div className="px-4 pt-4">
          <TabBar value={tab} onChange={setTab} tabs={[{ value: "unmatched", label: "Unmatched", count: unmatched.length }, { value: "matched", label: "Matched", count: matched.length }]} />
        </div>
        <DataTable columns={cols} rows={tab === "unmatched" ? unmatched : matched} rowKey={(b) => b.id} empty={tab === "unmatched" ? "Every bank line is reconciled." : "No matched lines yet."} initialSort={{ key: "date", dir: "desc" }} />
      </Panel>
      {review ? <MatchDialog txn={review} onClose={() => setReview(null)} /> : null}
    </div>
  );
}

function MatchDialog({ txn, onClose }: { txn: BankTxn; onClose: () => void }) {
  const { state, actions } = useDemo();
  const candidates = useMemo(() => {
    const linked = new Set(state.bank.flatMap((b) => (b.match ? [b.match.paymentId] : [])));
    const out: { docId: string; number: string; side: "AR" | "AP"; partner: string; paymentId: string; date: string; amount: number; exact: boolean }[] = [];
    for (const d of state.docs) {
      if (d.currency !== txn.currency) continue;
      if ((d.side === "AR") !== txn.amount > 0) continue;
      for (const p of d.payments) {
        if (linked.has(p.id)) continue;
        out.push({ docId: d.id, number: d.number, side: d.side, partner: findPartner(state, d.partnerId)?.name ?? "", paymentId: p.id, date: p.date, amount: p.amount, exact: Math.abs(p.amount - Math.abs(txn.amount)) < 0.005 });
      }
    }
    return out.sort((a, b) => Number(b.exact) - Number(a.exact));
  }, [state, txn]);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl border-border bg-card">
        <DialogHeader>
          <DialogTitle className="text-base">Review bank line</DialogTitle>
          <DialogDescription className="text-sm">{fmtDate(txn.date)} · {txn.description} · {fmtMoney(txn.amount, txn.currency)}</DialogDescription>
        </DialogHeader>
        <div>
          <div className="mb-1.5 text-[10px] font-medium font-mono uppercase tracking-[0.1em] text-muted-foreground">Recorded payments without a bank line</div>
          {candidates.length === 0 ? <p className="text-sm text-muted-foreground">No recorded payment fits this line. Categorize it instead.</p> : null}
          <ul>
            {candidates.slice(0, 6).map((c) => (
              <li key={c.paymentId} className="flex items-center justify-between gap-2 border-b border-border/60 py-1.5 text-sm last:border-0">
                <span className="min-w-0">
                  <span className="font-medium">{c.number}</span> <span className="text-muted-foreground">· {c.partner} · {fmtDate(c.date)}</span>
                  {c.exact ? <Pill tone="success" className="ml-1.5">Exact amount</Pill> : null}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="tabular-nums">{fmtMoney(c.amount, txn.currency)}</span>
                  <Button size="xs" disabled={!c.exact} title={c.exact ? undefined : "Amounts differ"} onClick={() => { actions.matchBank(txn.id, c.docId, c.paymentId); toast.success(`Matched to ${c.number}`); onClose(); }}>Match</Button>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <DemoNote>Matching only links two demo records. It does not move money.</DemoNote>
        <DialogFooter className="sm:justify-between">
          <div className="flex gap-2">
            {(txn.amount < 0 ? ["Bank fee", "Other expense"] : ["Unidentified deposit", "Other income"]).map((c) => (
              <Button key={c} size="sm" variant="outline" className="border-border bg-transparent" onClick={() => { actions.categorizeBank(txn.id, c); toast.success(`Categorized as ${c}`); onClose(); }}>{c}</Button>
            ))}
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

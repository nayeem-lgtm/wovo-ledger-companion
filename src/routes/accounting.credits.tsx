import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { DocLink, MemoDialog, PartnerLink } from "@/components/wovo/docs";
import { DataTable, Kpi, PageHeader, Panel, Pill, type Column } from "@/components/wovo/ui";
import { fmtDate, fmtMoney } from "@/lib/acct/dates";
import { findPartner, sourceDrift, toBase } from "@/lib/acct/engine";
import { pageHead } from "@/lib/acct/head";
import { useDemo } from "@/lib/acct/store";
import type { Memo } from "@/lib/acct/types";

export const Route = createFileRoute("/accounting/credits")({
  head: () => pageHead("Credit Memos & Adjustments", "Credit and debit adjustments linked to their source documents, on fictional demo data."),
  component: Credits,
});

function Credits() {
  const { state, can } = useDemo();
  const [open, setOpen] = useState(false);
  const review = state.docs.filter((d) => sourceDrift(state, d) !== 0);
  const sum = (kind: Memo["kind"]) => state.memos.filter((m) => m.kind === kind).reduce((t, m) => t + toBase(state, m.amount, m.currency), 0);
  const cols: Column<Memo>[] = [
    { key: "number", header: "Memo", sort: (m) => m.number, cell: (m) => <span className="font-medium">{m.number}</span> },
    { key: "date", header: "Date", sort: (m) => m.date, cell: (m) => <span className="whitespace-nowrap tabular-nums">{fmtDate(m.date)}</span> },
    { key: "kind", header: "Type", sort: (m) => m.kind, cell: (m) => <Pill tone={m.kind === "credit" ? "success" : "warning"}>{m.kind === "credit" ? "Credit" : "Debit"} · {m.side}</Pill> },
    { key: "partner", header: "Partner", sort: (m) => findPartner(state, m.partnerId)?.name ?? "", cell: (m) => { const p = findPartner(state, m.partnerId); return p ? <PartnerLink id={p.id} kind={p.kind}>{p.name}</PartnerLink> : m.partnerId; } },
    { key: "doc", header: "Source document", cell: (m) => { const d = state.docs.find((x) => x.id === m.docId); return d ? <DocLink doc={d}>{d.number}</DocLink> : "—"; } },
    { key: "reason", header: "Reason", cell: (m) => <span className="text-muted-foreground">{m.reason}</span> },
    { key: "amount", header: "Amount", align: "right", sort: (m) => m.amount, cell: (m) => `${m.kind === "credit" ? "−" : "+"}${fmtMoney(m.amount, m.currency)}` },
    { key: "by", header: "By", cell: (m) => <span className="text-muted-foreground">{m.by}</span> },
  ];
  return (
    <div>
      <PageHeader
        title="Credit Memos & Adjustments"
        subtitle="Every memo is linked to its source document. Issued documents are never edited."
        actions={<Button size="sm" disabled={!can.edit} title={can.edit ? undefined : can.reason} onClick={() => setOpen(true)}><Plus strokeWidth={1.5} /> New memo</Button>}
      />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Memos" value={String(state.memos.length)} />
        <Kpi label="Credits · USD equiv." value={fmtMoney(sum("credit"))} />
        <Kpi label="Debits · USD equiv." value={fmtMoney(sum("debit"))} />
        <Kpi label="Adjustment reviews" value={String(review.length)} sub="Source changed after snapshot" {...(review.length ? { tone: "warning" as const } : {})} />
      </div>
      {review.length ? (
        <Panel title="Adjustment review · source changed after generation" className="mb-6" bodyClassName="p-0">
          <ul>
            {review.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-2 text-sm last:border-0">
                <span><DocLink doc={d}>{d.number}</DocLink> <span className="text-muted-foreground">· {findPartner(state, d.partnerId)?.name} · snapshot preserved</span></span>
                <span className="tabular-nums">{fmtMoney(sourceDrift(state, d), d.currency)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
      <Panel bodyClassName="p-0">
        <DataTable columns={cols} rows={state.memos} rowKey={(m) => m.id} empty="No memos yet." initialSort={{ key: "date", dir: "desc" }} />
      </Panel>
      {open ? <MemoDialog onClose={() => setOpen(false)} /> : null}
    </div>
  );
}

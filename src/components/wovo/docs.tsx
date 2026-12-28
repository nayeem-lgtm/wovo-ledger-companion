import { Link } from "@tanstack/react-router";
import { AlertTriangle, Ban, CheckCircle2, CreditCard, ExternalLink, FileMinus2, Plus, Printer, RefreshCw, Send, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { ACCOUNTS, CAMPAIGNS, NETWORKS, accountName } from "@/lib/acct/data";
import { addDays, fmtDate, fmtMoney, fmtRange, isValidDate, round2 } from "@/lib/acct/dates";
import { buildJournal, docView, entityName, findPartner, memosFor, partnersFor, sourceDrift, taxRateFor } from "@/lib/acct/engine";
import { useDemo } from "@/lib/acct/store";
import type { Doc, DocLine, Side } from "@/lib/acct/types";
import { cn } from "@/lib/utils";

import { DemoNote, DocStatus, Field, Help, KV, Pick, Pill, inputCls, labelCls } from "./ui";
import { InvoiceSheet } from "./invoice-sheet";

export function PartnerLink({ id, kind, children, className }: { id: string; kind: "publisher" | "buyer"; children: ReactNode; className?: string }) {
  const cls = cn("rounded-sm hover:text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring", className);
  return kind === "publisher" ? (
    <Link to="/publishers/$id" params={{ id }} search={{ tab: "finance" }} className={cls} onClick={(e) => e.stopPropagation()}>
      {children}
    </Link>
  ) : (
    <Link to="/buyers/$id" params={{ id }} search={{ tab: "finance" }} className={cls} onClick={(e) => e.stopPropagation()}>
      {children}
    </Link>
  );
}

export function DocLink({ doc, children, className }: { doc: Pick<Doc, "id" | "side">; children: ReactNode; className?: string }) {
  const cls = cn("rounded-sm font-medium hover:text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring", className);
  return doc.side === "AR" ? (
    <Link to="/accounting/receivables" search={{ tab: "docs", doc: doc.id }} className={cls} onClick={(e) => e.stopPropagation()}>
      {children}
    </Link>
  ) : (
    <Link to="/accounting/payables" search={{ tab: "docs", doc: doc.id }} className={cls} onClick={(e) => e.stopPropagation()}>
      {children}
    </Link>
  );
}

function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="border-t border-border px-5 py-3.5">
      <div className="mb-2 flex items-center justify-between">
        <h3 className={labelCls}>{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function DocDrawer({ docId, onClose }: { docId: string | undefined; onClose: () => void }) {
  const { state, actions, can } = useDemo();
  const doc = state.docs.find((d) => d.id === docId);
  const [dialog, setDialog] = useState<"pay" | "void" | "print" | "memo" | null>(null);
  const journal = useMemo(() => (doc ? buildJournal(state).filter((j) => j.docId === doc.id) : []), [state, doc]);

  if (!doc) {
    return (
      <Sheet open={Boolean(docId)} onOpenChange={(o) => !o && onClose()}>
        <SheetContent className="w-full border-border bg-card sm:max-w-md">
          <SheetTitle>Document not found</SheetTitle>
          <SheetDescription>It may have been removed by a demo reset.</SheetDescription>
        </SheetContent>
      </Sheet>
    );
  }
  const view = docView(state, doc);
  const partner = findPartner(state, doc.partnerId);
  const drift = sourceDrift(state, doc);
  const memos = memosFor(state, doc.id);
  const ar = doc.side === "AR";
  const money = (n: number) => fmtMoney(n, doc.currency);
  const net = round2(doc.sourceAmount + doc.adjustments);
  const off = !can.edit;

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden border-border bg-card p-0 sm:max-w-xl">
        <div className="px-5 pb-3 pt-5">
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <SheetTitle className="text-base">{doc.number}</SheetTitle>
            <DocStatus view={view} />
            {doc.manual ? <Pill>Manual</Pill> : <Pill>Auto-generated</Pill>}
            <Pill tone="warning">DEMO</Pill>
          </div>
          <SheetDescription className="mt-1 text-sm">
            {ar ? "Buyer invoice (accounts receivable)" : "Publisher bill / payout (accounts payable)"} · {entityName(state, doc.entityId)}
          </SheetDescription>
        </div>
        <div className="flex-1 overflow-y-auto">
          <section className="grid grid-cols-2 gap-x-6 px-5 pb-3">
            <div>
              <KV k={ar ? "Buyer" : "Publisher"}>
                {partner ? (
                  <PartnerLink id={partner.id} kind={partner.kind} className="inline-flex items-center gap-1 font-medium">
                    {partner.name} <ExternalLink className="size-3" strokeWidth={1.5} />
                  </PartnerLink>
                ) : (
                  doc.partnerId
                )}
              </KV>
              <KV k="Service period">{fmtRange(doc.periodStart, doc.periodEnd)}</KV>
              <KV k="Terms">{doc.termsLabel}</KV>
              {doc.campaign ? <KV k="Campaign">{doc.campaign}</KV> : null}
            </div>
            <div>
              <KV k={ar ? "Issue date" : "Bill date"}>{fmtDate(doc.issueDate)}</KV>
              <KV k="Due date">{fmtDate(doc.dueDate)}</KV>
              <KV k="Currency">{doc.currency}</KV>
              <KV k="Ledger account">{accountName(doc.ledgerAccount)}</KV>
            </div>
          </section>

          {drift ? (
            <div className="mx-5 mb-3 rounded-md border border-info/30 bg-info/10 p-3 text-sm">
              <div className="flex items-center gap-1.5 font-medium text-info">
                <AlertTriangle className="size-3.5" strokeWidth={1.5} /> Adjustment review
              </div>
              <p className="mt-1 text-muted-foreground">
                Source data for this period changed by <span className="font-medium text-foreground">{money(drift)}</span> after the snapshot of {doc.snapshotAt}. The snapshot and this document are preserved.
              </p>
              <Button
                size="xs"
                variant="outline"
                className="mt-2 border-border bg-transparent"
                disabled={off}
                onClick={() => {
                  actions.resolveDrift(doc.id);
                  toast.success(doc.status === "issued" ? "Adjustment memo created" : "Draft refreshed from source");
                }}
              >
                <RefreshCw strokeWidth={1.5} /> {doc.status === "issued" ? `Create ${drift < 0 ? "credit" : "debit"} memo for the difference` : "Refresh draft from source"}
              </Button>
            </div>
          ) : null}

          <Section
            title="Amounts"
            action={
              <Help title="Source math">
                <p>{ar ? "Buyer invoices use gross billable approved revenue." : "Publisher bills use the approved publisher payout only, never revenue or profit."}</p>
                <ol className="list-decimal space-y-1 pl-4 tabular-nums">
                  <li>Imported {doc.eventCount || "—"} source events for the period{doc.duplicatesRemoved ? `, ${doc.duplicatesRemoved} duplicate(s) removed by unique event ID` : ""}</li>
                  <li>Source {ar ? "revenue" : "payout"} {money(doc.sourceAmount)}</li>
                  <li>Fraud reversals and adjustments {money(doc.adjustments)}</li>
                  <li>Net {money(net)}{doc.discount ? ` − discount ${money(doc.discount)}` : ""}{doc.tax ? ` + tax ${doc.taxRate}% ${money(doc.tax)}` : ""} = {money(doc.total)}</li>
                  <li>Held or disputed {money(doc.heldAmount)} is excluded and flagged, not billed</li>
                </ol>
              </Help>
            }
          >
            <div className="grid grid-cols-2 gap-x-6">
              <div>
                <KV k={ar ? "Source revenue" : "Source payout"}>{money(doc.sourceAmount)}</KV>
                <KV k="Adjustments / reversals">{money(doc.adjustments)}</KV>
                {doc.discount ? <KV k="Discount">−{money(doc.discount)}</KV> : null}
                <KV k={`Tax${doc.taxRate ? ` (${doc.taxRate}%)` : ""}`}>{money(doc.tax)}</KV>
                <KV k="Total"><span className="font-semibold">{money(doc.total)}</span></KV>
              </div>
              <div>
                <KV k="Payments (simulated)">−{money(view.paid)}</KV>
                <KV k="Credit / debit memos">{money(view.memoNet)}</KV>
                <KV k="Balance"><span className={cn("font-semibold", view.overdue && "text-destructive")}>{money(view.balance)}</span></KV>
                <KV k="Held / disputed (excluded)"><span className={doc.heldAmount ? "text-warning" : ""}>{money(doc.heldAmount)}</span></KV>
              </div>
            </div>
          </Section>

          <Section title="Source breakdown">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] font-mono uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="py-1 font-medium">Network · campaign</th>
                  <th className="py-1 font-medium">Traffic</th>
                  <th className="py-1 text-right font-medium">Qty</th>
                  <th className="py-1 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {doc.lines.map((l, i) => (
                  <tr key={i} className="border-t border-border/60">
                    <td className="py-1.5 pr-2">{l.description}</td>
                    <td className="py-1.5 text-muted-foreground">{l.trafficType ?? "—"}</td>
                    <td className="py-1.5 text-right tabular-nums">{l.qty}</td>
                    <td className="py-1.5 text-right tabular-nums">{money(l.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {doc.idemKey ? <p className="mt-2 break-all text-xs text-muted-foreground">Idempotency key: {doc.idemKey}</p> : null}
          </Section>

          <Section title={`Payments · ${doc.payments.length}`}>
            {doc.payments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payment recorded.</p>
            ) : (
              <ul className="space-y-1">
                {doc.payments.map((p) => (
                  <li key={p.id} className="flex justify-between text-sm tabular-nums">
                    <span className="text-muted-foreground">{fmtDate(p.date)} · {p.method} · {p.reference}</span>
                    <span>{money(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {memos.length ? (
            <Section title="Linked credit / debit memos">
              <ul className="space-y-1">
                {memos.map((m) => (
                  <li key={m.id} className="flex justify-between gap-3 text-sm tabular-nums">
                    <span className="min-w-0 truncate text-muted-foreground">{m.number} · {m.kind} · {m.reason}</span>
                    <span>{m.kind === "credit" ? "−" : "+"}{money(m.amount)}</span>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          <Section title="Ledger (conceptual double entry)">
            {journal.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing is posted until the document is {ar ? "issued" : "approved"}.</p>
            ) : (
              <table className="w-full text-sm tabular-nums">
                <tbody>
                  {journal.flatMap((j) =>
                    j.lines.map((l, i) => (
                      <tr key={j.id + i} className={i === 0 ? "border-t border-border/60" : ""}>
                        <td className="py-1 text-muted-foreground">{i === 0 ? fmtDate(j.date) : ""}</td>
                        <td className={cn("py-1", l.credit > 0 && "pl-4")}>{l.debit > 0 ? "Dr" : "Cr"} {accountName(l.account)}</td>
                        <td className="py-1 text-right">{money(l.debit || l.credit)}</td>
                      </tr>
                    )),
                  )}
                </tbody>
              </table>
            )}
          </Section>

          <Section title="Audit trail">
            <ul className="space-y-1.5">
              {[...doc.audit].reverse().map((a, i) => (
                <li key={i} className="text-sm">
                  <span className="text-xs text-muted-foreground">{a.at} · {a.by}</span>
                  <br />
                  {a.text}
                </li>
              ))}
            </ul>
            {doc.voidReason ? <p className="mt-2 text-sm text-muted-foreground">Void reason: {doc.voidReason}</p> : null}
          </Section>
        </div>

        <div className="border-t border-border px-5 py-3">
          {off ? <p className="mb-2 text-xs text-muted-foreground">{can.reason}.</p> : null}
          <div className="flex flex-wrap gap-2">
            {doc.status === "draft" ? (
              <Button size="sm" disabled={off} onClick={() => { actions.submitForReview(doc.id); toast.success(`${doc.number} submitted for review`); }}>
                <Send strokeWidth={1.5} /> Submit for review
              </Button>
            ) : null}
            {doc.status === "pending_review" ? (
              <Button size="sm" disabled={off} onClick={() => { actions.approve(doc.id); toast.success(`${doc.number} ${ar ? "issued" : "approved"}`, { description: ar ? "Nothing was sent to the buyer." : "No transfer was made." }); }}>
                <CheckCircle2 strokeWidth={1.5} /> {ar ? "Approve & issue" : "Approve bill"}
              </Button>
            ) : null}
            {doc.status === "issued" && view.balance > 0.004 ? (
              <Button size="sm" disabled={off} onClick={() => setDialog("pay")}>
                <CreditCard strokeWidth={1.5} /> Record payment
              </Button>
            ) : null}
            <Button size="sm" variant="outline" className="border-border bg-transparent" onClick={() => setDialog("print")}>
              <Printer strokeWidth={1.5} /> PDF / print preview
            </Button>
            {doc.status === "issued" ? (
              <Button size="sm" variant="outline" className="border-border bg-transparent" disabled={off} onClick={() => setDialog("memo")}>
                <FileMinus2 strokeWidth={1.5} /> Credit / debit memo
              </Button>
            ) : null}
            {doc.status !== "void" ? (
              <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" disabled={off || doc.payments.length > 0} title={doc.payments.length ? "Documents with payments cannot be voided; use a credit memo" : undefined} onClick={() => setDialog("void")}>
                <Ban strokeWidth={1.5} /> Void (review)
              </Button>
            ) : null}
          </div>
        </div>
        {dialog === "pay" ? <PaymentDialog doc={doc} onClose={() => setDialog(null)} /> : null}
        {dialog === "void" ? <VoidDialog doc={doc} onClose={() => setDialog(null)} /> : null}
        {dialog === "print" ? <PrintDialog doc={doc} onClose={() => setDialog(null)} /> : null}
        {dialog === "memo" ? <MemoDialog docId={doc.id} onClose={() => setDialog(null)} /> : null}
      </SheetContent>
    </Sheet>
  );
}

export function PaymentDialog({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const { state, actions } = useDemo();
  const view = docView(state, doc);
  const [amount, setAmount] = useState(view.balance.toFixed(2));
  const [date, setDate] = useState(state.asOf);
  const [method, setMethod] = useState("ACH (simulated)");
  const [reference, setReference] = useState(`SIM-${doc.number.replace(/\D/g, "")}-${doc.payments.length + 1}`);
  const n = Number(amount);
  const errAmount = !Number.isFinite(n) || n <= 0 ? "Enter an amount above 0." : n > view.balance + 0.004 ? `Cannot exceed the balance of ${fmtMoney(view.balance, doc.currency)}.` : undefined;
  const errDate = !isValidDate(date) ? "Enter a valid date." : date < doc.issueDate ? "Cannot be before the issue date." : undefined;
  const errRef = reference.trim().length < 3 ? "Enter a reference." : undefined;
  const remaining = Number.isFinite(n) ? round2(view.balance - n) : view.balance;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md border-border bg-card">
        <DialogHeader>
          <DialogTitle className="text-base">Record payment · {doc.number}</DialogTitle>
          <DialogDescription className="text-sm">A bookkeeping simulation. No money is moved and no bank is contacted.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Amount (${doc.currency})`} error={errAmount}>
            <input inputMode="decimal" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <Field label="Payment date" error={errDate}>
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Method">
            <Pick label="Method" value={method} onChange={setMethod} options={["ACH (simulated)", "Wire (simulated)", "Card (simulated)"].map((m) => ({ value: m, label: m }))} />
          </Field>
          <Field label="Reference" error={errRef}>
            <input className={inputCls} value={reference} maxLength={40} onChange={(e) => setReference(e.target.value)} />
          </Field>
        </div>
        <div className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-sm">
          <span className="text-muted-foreground">Balance after this payment</span>
          <span className="font-semibold tabular-nums">{fmtMoney(Math.max(remaining, 0), doc.currency)} {remaining <= 0.004 ? "· Paid" : "· Partially paid"}</span>
        </div>
        <div className="flex gap-2">
          <Button size="xs" variant="outline" className="border-border bg-transparent" onClick={() => setAmount(view.balance.toFixed(2))}>Full balance</Button>
          <Button size="xs" variant="outline" className="border-border bg-transparent" onClick={() => setAmount((view.balance / 2).toFixed(2))}>Half</Button>
        </div>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button
            size="sm"
            disabled={Boolean(errAmount || errDate || errRef)}
            onClick={() => {
              actions.recordPayment(doc.id, { amount: n, date, method, reference: reference.trim() });
              toast.success(`Payment recorded on ${doc.number}`, { description: `${fmtMoney(n, doc.currency)} simulated. Balance ${fmtMoney(Math.max(remaining, 0), doc.currency)}.` });
              onClose();
            }}
          >
            Record payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function VoidDialog({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const { actions } = useDemo();
  const [reason, setReason] = useState("");
  const [checked, setChecked] = useState(false);
  const ok = reason.trim().length >= 10 && checked;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md border-border bg-card">
        <DialogHeader>
          <DialogTitle className="text-base">Void review · {doc.number}</DialogTitle>
          <DialogDescription className="text-sm">Voiding is only possible through review, with a reason. The document stays in the audit trail and its period can be generated again.</DialogDescription>
        </DialogHeader>
        <Field label="Reason for voiding" hint="At least 10 characters.">
          <textarea className={`${inputCls} h-20 py-1.5`} value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={checked} onCheckedChange={(v) => setChecked(v === true)} /> I reviewed this document and confirm it should be voided.
        </label>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" variant="destructive" disabled={!ok} onClick={() => { actions.voidDoc(doc.id, reason.trim()); toast.success(`${doc.number} voided`); onClose(); }}>
            Void document
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function PrintDialog({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const { state } = useDemo();
  const partner = findPartner(state, doc.partnerId);
  const view = docView(state, doc);
  const ar = doc.side === "AR";
  const money = (n: number) => fmtMoney(n, doc.currency);
  const sub = round2(doc.lines.reduce((s, l) => s + l.amount, 0));
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={cn("max-h-[92vh] overflow-y-auto border-border bg-card", ar ? "sm:max-w-[848px]" : "max-w-3xl")}>
        <DialogHeader>
          <DialogTitle className="text-base">PDF / print preview · {doc.number}</DialogTitle>
          <DialogDescription className="text-sm">Preview only. Nothing is sent to the {ar ? "buyer" : "publisher"}.</DialogDescription>
        </DialogHeader>
        {ar ? <div className="overflow-x-auto"><InvoiceSheet doc={doc} /></div> : <div className="print-sheet relative overflow-hidden rounded-md bg-paper p-8 text-[12px] text-paper-foreground">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="-rotate-[24deg] select-none text-[120px] font-bold tracking-widest text-paper-foreground/10">DEMO</span>
          </div>
          <div className="relative">
            <div className="flex items-start justify-between gap-6">
              <div>
                <div className="text-xl font-semibold lowercase tracking-tight">wovo</div>
                <div className="mt-1 text-paper-muted">{entityName(state, doc.entityId)}</div>
                <div className="text-paper-muted">100 Demo Street, Example City · finance@wovo.example</div>
              </div>
              <div className="text-right">
                <div className="text-lg font-semibold uppercase tracking-wide">{ar ? "Invoice" : "Payout statement"}</div>
                <div className="tabular-nums">{doc.number}</div>
                <div className="mt-1 text-paper-muted">{view.label}{view.overdue ? " · overdue" : ""}</div>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-6">
              <div>
                <div className="text-[10px] font-semibold font-mono uppercase tracking-[0.1em] text-paper-muted">{ar ? "Bill to" : "Pay to"}</div>
                <div className="font-medium">{partner?.legalName ?? doc.partnerId}</div>
                <div className="text-paper-muted">{partner?.address}</div>
              </div>
              <div className="tabular-nums">
                <div className="flex justify-between"><span className="text-paper-muted">Service period</span><span>{fmtRange(doc.periodStart, doc.periodEnd)}</span></div>
                <div className="flex justify-between"><span className="text-paper-muted">{ar ? "Issue date" : "Bill date"}</span><span>{fmtDate(doc.issueDate)}</span></div>
                <div className="flex justify-between"><span className="text-paper-muted">Terms</span><span>{doc.termsLabel}</span></div>
                <div className="flex justify-between font-semibold"><span>Due date</span><span>{fmtDate(doc.dueDate)}</span></div>
              </div>
            </div>
            <table className="mt-6 w-full tabular-nums">
              <thead>
                <tr className="border-b border-paper-border text-left text-[10px] font-mono uppercase tracking-[0.1em] text-paper-muted">
                  <th className="py-1.5 font-semibold">Description</th>
                  <th className="py-1.5 text-right font-semibold">Qty</th>
                  <th className="py-1.5 text-right font-semibold">Rate</th>
                  <th className="py-1.5 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {doc.lines.map((l, i) => (
                  <tr key={i} className="border-b border-paper-border">
                    <td className="py-1.5 pr-3">{l.description}</td>
                    <td className="py-1.5 text-right">{l.qty}</td>
                    <td className="py-1.5 text-right">{money(l.rate)}</td>
                    <td className="py-1.5 text-right">{money(l.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="ml-auto mt-4 w-64 space-y-1 tabular-nums">
              <div className="flex justify-between"><span className="text-paper-muted">Subtotal</span><span>{money(sub)}</span></div>
              {doc.discount ? <div className="flex justify-between"><span className="text-paper-muted">Discount</span><span>−{money(doc.discount)}</span></div> : null}
              <div className="flex justify-between"><span className="text-paper-muted">Tax {doc.taxRate ? `(${doc.taxRate}%)` : ""}</span><span>{money(doc.tax)}</span></div>
              <div className="flex justify-between border-t border-paper-border pt-1 font-semibold"><span>Total</span><span>{money(doc.total)}</span></div>
              <div className="flex justify-between"><span className="text-paper-muted">Paid / credited</span><span>−{money(round2(view.paid - view.memoNet))}</span></div>
              <div className="flex justify-between font-semibold"><span>Balance due</span><span>{money(view.balance)}</span></div>
            </div>
            {doc.paymentMethod || doc.notes ? (
              <div className="mt-5 text-paper-muted">
                {doc.paymentMethod ? <div>Payment method: {doc.paymentMethod}</div> : null}
                {doc.notes ? <div>Notes: {doc.notes}</div> : null}
              </div>
            ) : null}
            <p className="mt-6 border-t border-paper-border pt-3 text-[10px] text-paper-muted">DEMO document with fictional data. Not a real invoice or remittance. No payment is requested or made.</p>
          </div>
        </div>}
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
          <Button size="sm" onClick={() => window.print()}>
            <Printer strokeWidth={1.5} /> Print
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function MemoDialog({ docId, side, onClose }: { docId?: string; side?: Side; onClose: () => void }) {
  const { state, actions } = useDemo();
  const candidates = useMemo(() => state.docs.filter((d) => d.status === "issued" && (!side || d.side === side)), [state.docs, side]);
  const [selected, setSelected] = useState(docId ?? candidates[0]?.id ?? "");
  const [kind, setKind] = useState<"credit" | "debit">("credit");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const doc = state.docs.find((d) => d.id === selected);
  const view = doc ? docView(state, doc) : null;
  const n = Number(amount);
  const errAmount = !doc ? "Choose a source document." : !Number.isFinite(n) || n <= 0 ? "Enter an amount above 0." : kind === "credit" && view && n > view.balance + 0.004 ? `A credit cannot exceed the open balance of ${fmtMoney(view.balance, doc.currency)}.` : undefined;
  const errReason = reason.trim().length < 5 ? "Enter a reason (at least 5 characters)." : undefined;
  const [tried, setTried] = useState(false);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md border-border bg-card">
        <DialogHeader>
          <DialogTitle className="text-base">New credit / debit memo</DialogTitle>
          <DialogDescription className="text-sm">A memo is always linked to its source document. The original stays unchanged.</DialogDescription>
        </DialogHeader>
        <Field label="Source document">
          <Pick
            label="Source document"
            value={selected || "none"}
            onChange={setSelected}
            disabled={Boolean(docId)}
            options={candidates.length ? candidates.map((d) => ({ value: d.id, label: `${d.number} · ${findPartner(state, d.partnerId)?.name ?? ""} · balance ${fmtMoney(docView(state, d).balance, d.currency)}` })) : [{ value: "none", label: "No issued documents" }]}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <Pick label="Memo type" value={kind} onChange={(v) => setKind(v as "credit" | "debit")} options={[{ value: "credit", label: "Credit (lowers balance)" }, { value: "debit", label: "Debit (raises balance)" }]} />
          </Field>
          <Field label={`Amount${doc ? ` (${doc.currency})` : ""}`} error={tried || amount ? errAmount : undefined}>
            <input inputMode="decimal" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
        </div>
        <Field label="Reason" error={tried ? errReason : undefined}>
          <input className={inputCls} value={reason} maxLength={120} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button
            size="sm"
            onClick={() => {
              setTried(true);
              if (errAmount || errReason || !doc) return;
              actions.createMemo({ docId: doc.id, kind, amount: n, reason: reason.trim() });
              toast.success(`${kind === "credit" ? "Credit" : "Debit"} memo linked to ${doc.number}`);
              onClose();
            }}
          >
            Create memo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface EditLine {
  item: string;
  description: string;
  qty: string;
  rate: string;
}

export function DocEditorDialog({ side, onClose, onCreated }: { side: Side; onClose: () => void; onCreated: (id: string) => void }) {
  const { state, actions } = useDemo();
  const ar = side === "AR";
  const partners = partnersFor(state, side);
  const [partnerId, setPartnerId] = useState(partners[0]?.id ?? "");
  const partner = partners.find((p) => p.id === partnerId);
  const [entityId, setEntityId] = useState(partner?.entityId ?? "us");
  const [campaign, setCampaign] = useState("none");
  const [currency, setCurrency] = useState(partner?.terms?.currency ?? "USD");
  const [issueDate, setIssueDate] = useState(state.asOf);
  const [tplId, setTplId] = useState("partner");
  const netFor = (tpl: string, pid: string) => {
    if (tpl === "partner") return partners.find((p) => p.id === pid)?.terms?.netDays ?? 30;
    return state.settings.templates.find((t) => t.id === tpl)?.netDays ?? 30;
  };
  const [dueDate, setDueDate] = useState(addDays(state.asOf, netFor("partner", partnerId)));
  const [ledger, setLedger] = useState(ar ? "4000" : "5000");
  const [lines, setLines] = useState<EditLine[]>([{ item: ar ? "Media services" : "", description: "", qty: "1", rate: "" }]);
  const [taxCode, setTaxCode] = useState(ar ? (partner?.taxCode ?? "NONE") : "NONE");
  const [discount, setDiscount] = useState("0");
  const [payMethod, setPayMethod] = useState("ACH");
  const [notes, setNotes] = useState("");
  const [tried, setTried] = useState(false);

  const recalcDue = (issue: string, tpl: string, pid: string) => {
    if (isValidDate(issue)) setDueDate(addDays(issue, netFor(tpl, pid)));
  };
  const pickPartner = (id: string) => {
    setPartnerId(id);
    const p = partners.find((x) => x.id === id);
    if (p) {
      setEntityId(p.entityId);
      setCurrency(p.terms?.currency ?? "USD");
      if (ar) setTaxCode(p.taxCode);
    }
    recalcDue(issueDate, tplId, id);
  };

  const parsed: DocLine[] = lines.map((l) => {
    const qty = Number(l.qty);
    const rate = Number(l.rate);
    return {
      description: [l.item.trim(), l.description.trim()].filter(Boolean).join(" · "),
      network: null,
      campaign: campaign === "none" ? null : campaign,
      trafficType: null,
      qty,
      rate,
      amount: round2(qty * rate),
    };
  });
  const lineOk = parsed.every((l) => l.description.length > 0 && Number.isFinite(l.qty) && l.qty > 0 && Number.isFinite(l.rate) && l.rate > 0);
  const sub = round2(parsed.reduce((s, l) => s + (Number.isFinite(l.amount) ? l.amount : 0), 0));
  const disc = Number(discount);
  const taxRate = taxRateFor(state, taxCode);
  const tax = round2(((sub - (Number.isFinite(disc) ? disc : 0)) * taxRate) / 100);
  const total = round2(sub - (Number.isFinite(disc) ? disc : 0) + tax);
  const errors: Record<string, string> = {};
  if (!partner) errors["partner"] = "Choose a partner.";
  if (!isValidDate(issueDate)) errors["issue"] = "Enter a valid date.";
  if (!isValidDate(dueDate) || dueDate < issueDate) errors["due"] = "Due date cannot be before the issue date.";
  if (!lineOk) errors["lines"] = "Each line needs a description, a quantity above 0 and a rate above 0.";
  if (!Number.isFinite(disc) || disc < 0 || disc > sub) errors["discount"] = "Discount must be between 0 and the subtotal.";
  const termOptions = [{ value: "partner", label: partner?.terms ? `Profile terms · Net ${partner.terms.netDays}` : "Profile terms (not set) · Net 30" }, ...state.settings.templates.map((t) => ({ value: t.id, label: t.name }))];
  const setLine = (i: number, patch: Partial<EditLine>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  const save = () => {
    setTried(true);
    if (Object.keys(errors).length || !partner) return;
    const label = termOptions.find((t) => t.value === tplId)?.label ?? "Custom";
    const id = actions.createManualDoc({
      side, partnerId, entityId, campaign: campaign === "none" ? "" : campaign, currency, issueDate, dueDate, termsLabel: label,
      ledgerAccount: ledger, lines: parsed, taxRate, discount: ar ? disc : 0, paymentMethod: ar ? `${payMethod} (display only)` : "", notes: notes.trim(),
    });
    toast.success(`Draft ${ar ? "invoice" : "bill"} saved`, { description: "It stays a draft until reviewed." });
    onCreated(id);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto border-border bg-card">
        <DialogHeader>
          <DialogTitle className="text-base">{ar ? "New invoice" : "New bill"} · manual draft</DialogTitle>
          <DialogDescription className="text-sm">Saved as a draft in the demo ledger. Nothing is sent and no money moves.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={ar ? "Buyer" : "Publisher"} error={tried ? errors["partner"] : undefined}>
            <Pick label={ar ? "Buyer" : "Publisher"} value={partnerId} onChange={pickPartner} options={partners.map((p) => ({ value: p.id, label: p.name }))} />
          </Field>
          <Field label="Legal entity">
            <Pick label="Legal entity" value={entityId} onChange={setEntityId} options={(state.settings.lists["entities"] ?? []).map((e) => ({ value: e["id"] ?? "", label: e["name"] ?? "" }))} />
          </Field>
          <Field label="Campaign">
            <Pick label="Campaign" value={campaign} onChange={setCampaign} options={[{ value: "none", label: "No campaign" }, ...CAMPAIGNS.map((c) => ({ value: c.name, label: c.name }))]} />
          </Field>
          <Field label="Currency">
            <Pick label="Currency" value={currency} onChange={setCurrency} options={(state.settings.lists["currencies"] ?? []).map((c) => ({ value: c["code"] ?? "", label: c["code"] ?? "" }))} />
          </Field>
          <Field label={ar ? "Issue date" : "Bill date"} error={tried ? errors["issue"] : undefined}>
            <input type="date" className={inputCls} value={issueDate} onChange={(e) => { setIssueDate(e.target.value); recalcDue(e.target.value, tplId, partnerId); }} />
          </Field>
          <Field label="Payment terms">
            <Pick label="Payment terms" value={tplId} onChange={(v) => { setTplId(v); recalcDue(issueDate, v, partnerId); }} options={termOptions} />
          </Field>
          <Field label="Due date" error={tried ? errors["due"] : undefined} hint="Issue date + net days. Editable.">
            <input type="date" className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
          <Field label="Ledger account">
            <Pick label="Ledger account" value={ledger} onChange={setLedger} options={ACCOUNTS.map((a) => ({ value: a.code, label: `${a.code} · ${a.name}` }))} />
          </Field>
          {ar ? (
            <Field label="Payment method (display)">
              <Pick label="Payment method" value={payMethod} onChange={setPayMethod} options={(state.settings.lists["paymentMethods"] ?? []).map((m) => ({ value: m["name"] ?? "", label: m["name"] ?? "" }))} />
            </Field>
          ) : null}
        </div>

        <div>
          <div className={`${labelCls} mb-1.5`}>Line items</div>
          <div className="space-y-1.5">
            {lines.map((l, i) => (
              <div key={i} className={cn("grid gap-1.5", ar ? "grid-cols-[1fr_1.4fr_64px_88px_96px_28px]" : "grid-cols-[1.6fr_64px_88px_96px_28px]")}>
                {ar ? <input aria-label={`Line ${i + 1} item or service`} placeholder="Item / service" className={inputCls} value={l.item} maxLength={60} onChange={(e) => setLine(i, { item: e.target.value })} /> : null}
                <input aria-label={`Line ${i + 1} description`} placeholder="Description" className={inputCls} value={l.description} maxLength={120} onChange={(e) => setLine(i, { description: e.target.value })} />
                <input aria-label={`Line ${i + 1} quantity`} placeholder="Qty" inputMode="decimal" className={`${inputCls} text-right`} value={l.qty} onChange={(e) => setLine(i, { qty: e.target.value })} />
                <input aria-label={`Line ${i + 1} rate`} placeholder="Rate" inputMode="decimal" className={`${inputCls} text-right`} value={l.rate} onChange={(e) => setLine(i, { rate: e.target.value })} />
                <div className="flex h-8 items-center justify-end text-sm tabular-nums">{fmtMoney(Number.isFinite(parsed[i]?.amount ?? NaN) ? (parsed[i]?.amount ?? 0) : 0, currency)}</div>
                <Button size="icon-xs" variant="ghost" className="mt-1" aria-label={`Remove line ${i + 1}`} disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>
                  <Trash2 strokeWidth={1.5} />
                </Button>
              </div>
            ))}
          </div>
          {tried && errors["lines"] ? <p className="mt-1 text-xs text-destructive">{errors["lines"]}</p> : null}
          <Button size="xs" variant="outline" className="mt-2 border-border bg-transparent" onClick={() => setLines((ls) => [...ls, { item: "", description: "", qty: "1", rate: "" }])}>
            <Plus strokeWidth={1.5} /> Add line
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_260px]">
          <Field label={ar ? "Notes / terms" : "Notes"}>
            <textarea className={`${inputCls} h-24 py-1.5`} value={notes} maxLength={400} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Tax code">
                <Pick label="Tax code" value={taxCode} onChange={setTaxCode} options={(state.settings.lists["taxCodes"] ?? []).map((t) => ({ value: t["code"] ?? "", label: `${t["code"]} · ${t["rate"]}%` }))} />
              </Field>
              {ar ? (
                <Field label="Discount" error={tried ? errors["discount"] : undefined}>
                  <input inputMode="decimal" className={inputCls} value={discount} onChange={(e) => setDiscount(e.target.value)} />
                </Field>
              ) : null}
            </div>
            <div className="rounded-md border border-border bg-background px-3 py-2">
              <KV k="Subtotal">{fmtMoney(sub, currency)}</KV>
              {ar ? <KV k="Discount">−{fmtMoney(Number.isFinite(disc) ? disc : 0, currency)}</KV> : null}
              <KV k={`Tax (${taxRate}%)`}>{fmtMoney(tax, currency)}</KV>
              <KV k="Total"><span className="font-semibold">{fmtMoney(total, currency)}</span></KV>
            </div>
          </div>
        </div>
        <DemoNote>Manual documents follow the same path: Draft → Pending review → {ar ? "Issued" : "Approved"} → Partially paid → Paid.</DemoNote>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={save}>Save draft</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { NETWORKS };

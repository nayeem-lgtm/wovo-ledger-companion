import { CalendarDays, Pencil } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { CYCLE_LABEL, CYCLE_RULE } from "@/lib/acct/data";
import { addDays, fmtDate, fmtMoney, fmtRange, isValidDate, maxDate } from "@/lib/acct/dates";
import { basePeriod, currentCycle, lastGeneratedEnd, outstanding, partnerPeriods, termsLabel, type Period } from "@/lib/acct/engine";
import { useDemo } from "@/lib/acct/store";
import type { Anchor, Buyer, Cycle, Partner, Publisher, Terms } from "@/lib/acct/types";

import { DemoNote, Field, Help, KV, Panel, Pick, Pill, inputCls, labelCls } from "./ui";

const NET_OPTIONS = ["0", "1", "7", "10", "14", "15", "30", "45", "60"];
const ANCHOR_LABEL: Record<Anchor, string> = { issue_date: "Issue date", period_end: "Period end" };
const PAY_METHODS = ["ACH •••• 4821", "ACH •••• 0937", "Wire •••• 7754", "EFT •••• 3345", "Not provided"];
const DELIVERY = ["Email PDF (simulated)", "Buyer portal (simulated)", "E-invoice (simulated)", "Statement only (simulated)"];

/** Worked example that proves the dates of one period from the terms. */
export function TermsProof({ period, timezone, cutoffHour }: { period: Period; timezone: string; cutoffHour: number }) {
  const t = period.terms;
  return (
    <>
      <p>
        <strong>Frequency</strong> ({CYCLE_LABEL[t.cycle]}: {CYCLE_RULE[t.cycle]}) sets the service period. <strong>Net days</strong> only set the due date. They are independent.
      </p>
      <ol className="list-decimal space-y-1 pl-4 tabular-nums">
        <li>Service period: {fmtRange(period.start, period.end)}{period.clipped ? " (cut at a terms change)" : ""}</li>
        <li>
          Close: period end + 1 day = {fmtDate(period.close)}, {String(cutoffHour).padStart(2, "0")}:00 {timezone}
        </li>
        <li>Issue date = close date = {fmtDate(period.issue)}</li>
        <li>
          Due: {t.anchor === "issue_date" ? `issue date ${fmtDate(period.issue)}` : `period end ${fmtDate(period.end)}`} + {t.netDays} days = <strong>{fmtDate(period.due)}</strong>
        </li>
      </ol>
      <p className="text-muted-foreground">Calendar arithmetic handles month ends, year rollover and leap days.</p>
    </>
  );
}

export function NeedsTerms() {
  return <Pill tone="warning">Needs terms</Pill>;
}

export function TermsCard({ partner }: { partner: Partner }) {
  const { state, can } = useDemo();
  const [open, setOpen] = useState(false);
  const cycle = useMemo(() => currentCycle(state, partner), [state, partner]);
  const out = useMemo(() => outstanding(state, partner.id), [state, partner.id]);
  const t = partner.terms;
  const isPub = partner.kind === "publisher";

  return (
    <Panel
      title="Payment terms"
      className="h-full"
      action={
        <>
          {cycle ? (
            <Help title="How these dates are calculated">
              <TermsProof period={cycle.period} timezone={state.settings.timezone} cutoffHour={state.settings.cutoffHour} />
            </Help>
          ) : null}
          <Button size="xs" variant="outline" className="border-border bg-transparent" onClick={() => setOpen(true)} disabled={!can.edit} title={can.edit ? undefined : can.reason}>
            <Pencil strokeWidth={1.5} /> {t ? "Edit terms" : "Set terms"}
          </Button>
        </>
      }
    >
      {!t ? (
        <div className="space-y-2">
          <NeedsTerms />
          <p className="text-xs text-muted-foreground">
            No billing cycle or net days are configured. {isPub ? "Bill" : "Invoice"} generation is skipped for this {isPub ? "publisher" : "buyer"} until terms are set.
          </p>
        </div>
      ) : (
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold">{termsLabel(t)}</span>
            {partner.kind === "buyer" && partner.billingType === "prepaid" ? <Pill tone="info">Prepaid</Pill> : null}
            {partner.kind === "publisher" && partner.complianceHold ? <Pill tone="danger">Compliance hold</Pill> : null}
          </div>
          <KV k="Billing cycle">{CYCLE_LABEL[t.cycle]}</KV>
          <KV k="Net days">Net {t.netDays}</KV>
          <KV k="Due-date anchor">{ANCHOR_LABEL[t.anchor]}</KV>
          <KV k="Effective from">{fmtDate(t.effectiveDate)}</KV>
          <KV k="Currency">{t.currency}</KV>
          {partner.kind === "publisher" ? (
            <>
              <KV k="Payment method">{partner.paymentMethod}</KV>
              <KV k="Minimum payout">{fmtMoney(partner.minPayout, t.currency)}</KV>
            </>
          ) : (
            <>
              <KV k="Invoice delivery">{partner.deliveryMethod}</KV>
              <KV k="Credit limit">{fmtMoney(partner.creditLimit, t.currency)}</KV>
            </>
          )}
          {partner.kind === "publisher" && partner.exceptionNotes ? <p className="mt-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-2 py-1.5 text-[11px] text-destructive">{partner.exceptionNotes}</p> : null}
          {cycle ? (
            <div className="mt-2 border-t border-border pt-2">
              <KV k="Next closing date">{fmtDate(cycle.period.close)}</KV>
              <KV k={isPub ? "Expected payout (to date)" : "Next invoice (to date)"}>{fmtMoney(cycle.rollup.net, t.currency)}</KV>
              <KV k={isPub ? "Payout due" : "Invoice due"}>{fmtDate(cycle.period.due)}</KV>
              <KV k="Outstanding">
                {fmtMoney(out.balance, out.currency)}
                {out.overdue > 0 ? <span className="text-destructive"> · {fmtMoney(out.overdue, out.currency)} overdue</span> : null}
              </KV>
            </div>
          ) : null}
        </div>
      )}
      {partner.termsAudit.length ? (
        <details className="mt-2 border-t border-border pt-2">
          <summary className="cursor-pointer text-[11px] text-muted-foreground hover:text-foreground">Terms audit log · {partner.termsAudit.length}</summary>
          <ul className="mt-1.5 space-y-1.5">
            {[...partner.termsAudit].reverse().map((a, i) => (
              <li key={i} className="text-[11px]">
                <span className="text-muted-foreground">{a.at} · {a.by}</span>
                <br />
                {a.text}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {open ? <TermsDialog partner={partner} onClose={() => setOpen(false)} /> : null}
    </Panel>
  );
}

export function TermsDialog({ partner, onClose }: { partner: Partner; onClose: () => void }) {
  const { state, actions } = useDemo();
  const t = partner.terms;
  const lastGen = useMemo(() => lastGeneratedEnd(state, partner.id), [state, partner.id]);
  const defaultEffective = useMemo(() => {
    if (!t) return "2026-12-01";
    const open = basePeriod(t.cycle, state.asOf, state.settings.biweeklyAnchor).start;
    return lastGen ? maxDate(open, addDays(lastGen, 1)) : open;
  }, [t, state.asOf, state.settings.biweeklyAnchor, lastGen]);

  const [cycle, setCycle] = useState<Cycle>(t?.cycle ?? "monthly");
  const initNet = String(t?.netDays ?? 30);
  const [netChoice, setNetChoice] = useState(NET_OPTIONS.includes(initNet) ? initNet : "custom");
  const [netCustom, setNetCustom] = useState(initNet);
  const [effective, setEffective] = useState(defaultEffective);
  const [anchor, setAnchor] = useState<Anchor>(t?.anchor ?? "issue_date");
  const [currency, setCurrency] = useState(t?.currency ?? "USD");
  const pub = partner.kind === "publisher" ? partner : null;
  const buy = partner.kind === "buyer" ? partner : null;
  const [method, setMethod] = useState(pub?.paymentMethod ?? "");
  const [minPayout, setMinPayout] = useState(String(pub?.minPayout ?? 0));
  const [hold, setHold] = useState(pub?.complianceHold ?? false);
  const [notes, setNotes] = useState(pub?.exceptionNotes ?? "");
  const [delivery, setDelivery] = useState(buy?.deliveryMethod && DELIVERY.includes(buy.deliveryMethod) ? buy.deliveryMethod : (DELIVERY[0] ?? ""));
  const [credit, setCredit] = useState(String(buy?.creditLimit ?? 0));
  const [tried, setTried] = useState(false);

  const netDays = netChoice === "custom" ? Number(netCustom) : Number(netChoice);
  const errors: Record<string, string> = {};
  if (!Number.isInteger(netDays) || netDays < 0 || netDays > 180) errors["net"] = "Enter whole days between 0 and 180.";
  if (!isValidDate(effective)) errors["effective"] = "Enter a valid date.";
  else if (lastGen && effective <= lastGen) errors["effective"] = `Must be after ${fmtDate(lastGen)}. That period already has a document and is never re-cut.`;
  if (pub && (!Number.isFinite(Number(minPayout)) || Number(minPayout) < 0 || minPayout.trim() === "")) errors["min"] = "Enter an amount of 0 or more.";
  if (buy && (!Number.isFinite(Number(credit)) || Number(credit) < 0 || credit.trim() === "")) errors["credit"] = "Enter an amount of 0 or more.";
  if (pub && hold && notes.trim().length < 5) errors["notes"] = "Explain the hold (at least 5 characters).";
  const valid = Object.keys(errors).length === 0;
  const show = (k: string) => (tried || k === "effective" || k === "net" ? errors[k] : undefined);

  const draft: Terms = { cycle, netDays: Number.isFinite(netDays) ? netDays : 0, effectiveDate: effective, anchor, currency };
  const preview = useMemo(() => {
    if (!isValidDate(effective) || errors["net"]) return [];
    let history = partner.termsHistory.filter((h) => h.effectiveDate < effective);
    if (t && t.effectiveDate < effective) history = [...history, t];
    const from = maxDate(effective, addDays(state.asOf, -45));
    return partnerPeriods({ terms: draft, termsHistory: history }, from, addDays(maxDate(state.asOf, effective), 70), state.settings.biweeklyAnchor)
      .filter((p) => p.start >= effective)
      .slice(0, 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cycle, netDays, effective, anchor, currency, state.asOf]);
  const first = preview[0];

  const currencies = (state.settings.lists["currencies"] ?? []).map((c) => ({ value: c["code"] ?? "", label: c["code"] ?? "" })).filter((c) => c.value);

  const save = () => {
    setTried(true);
    if (!valid) return;
    const summary = `${t ? "Terms changed" : "Terms set"}: ${termsLabel(draft)} · ${ANCHOR_LABEL[anchor].toLowerCase()} anchor · ${currency} · effective ${fmtDate(effective)}${t ? ` (was ${termsLabel(t)})` : ""}${pub && hold !== pub.complianceHold ? ` · compliance hold ${hold ? "on" : "off"}` : ""}`;
    const extra: Partial<Publisher> & Partial<Buyer> = pub
      ? { paymentMethod: method, minPayout: Number(minPayout), complianceHold: hold, exceptionNotes: hold ? notes.trim() : notes.trim() }
      : { deliveryMethod: delivery, creditLimit: Number(credit) };
    actions.saveTerms(partner.id, draft, extra, summary);
    toast.success("Payment terms saved", { description: "Applies from the effective date. Existing documents are unchanged." });
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto border-border bg-card p-0">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-base">Payment terms · {partner.name}</DialogTitle>
          <DialogDescription className="text-xs">One record for this {partner.kind}. Accounting views read the same terms.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 px-5 py-4 md:grid-cols-2">
          <div className="space-y-3">
            <Field label="Start from a template">
              <Pick
                label="Terms template"
                value="none"
                onChange={(v) => {
                  const tpl = state.settings.templates.find((x) => x.id === v);
                  if (!tpl) return;
                  setCycle(tpl.cycle);
                  setAnchor(tpl.anchor);
                  const n = String(tpl.netDays);
                  setNetChoice(NET_OPTIONS.includes(n) ? n : "custom");
                  setNetCustom(n);
                }}
                options={[{ value: "none", label: "Choose a template…" }, ...state.settings.templates.map((x) => ({ value: x.id, label: x.name }))]}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Billing cycle">
                <Pick label="Billing cycle" value={cycle} onChange={(v) => setCycle(v as Cycle)} options={(Object.keys(CYCLE_LABEL) as Cycle[]).map((c) => ({ value: c, label: CYCLE_LABEL[c] }))} />
              </Field>
              <Field label="Net days" error={show("net")}>
                <div className="flex gap-1.5">
                  <Pick label="Net days" value={netChoice} onChange={setNetChoice} options={[...NET_OPTIONS.map((n) => ({ value: n, label: `Net ${n}` })), { value: "custom", label: "Custom" }]} />
                  {netChoice === "custom" ? <input aria-label="Custom net days" inputMode="numeric" className={`${inputCls} w-16`} value={netCustom} onChange={(e) => setNetCustom(e.target.value)} /> : null}
                </div>
              </Field>
              <Field label="Effective date" error={show("effective")} className="col-span-2" hint="Earlier periods keep the terms they had.">
                <input type="date" className={inputCls} value={effective} onChange={(e) => setEffective(e.target.value)} />
              </Field>
              <Field label="Due-date anchor">
                <Pick label="Due-date anchor" value={anchor} onChange={(v) => setAnchor(v as Anchor)} options={[{ value: "issue_date", label: "Issue date" }, { value: "period_end", label: "Period end" }]} />
              </Field>
              <Field label="Currency">
                <Pick label="Currency" value={currency} onChange={setCurrency} options={currencies} />
              </Field>
            </div>
            {pub ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Payment method (masked)">
                    <Pick label="Payment method" value={PAY_METHODS.includes(method) ? method : "Not provided"} onChange={setMethod} options={PAY_METHODS.map((m) => ({ value: m, label: m }))} />
                  </Field>
                  <Field label="Minimum payout" error={show("min")}>
                    <input inputMode="decimal" className={inputCls} value={minPayout} onChange={(e) => setMinPayout(e.target.value)} />
                  </Field>
                </div>
                <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                  <div>
                    <div className="text-xs font-medium">Compliance hold</div>
                    <div className="text-[11px] text-muted-foreground">Held publishers are skipped by bill generation.</div>
                  </div>
                  <Switch checked={hold} onCheckedChange={setHold} aria-label="Compliance hold" />
                </div>
                <Field label="Exception notes" error={show("notes")}>
                  <textarea className={`${inputCls} h-16 py-1.5`} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} />
                </Field>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Invoice delivery (simulated)">
                  <Pick label="Invoice delivery" value={delivery} onChange={setDelivery} options={DELIVERY.map((m) => ({ value: m, label: m }))} />
                </Field>
                <Field label="Credit limit" error={show("credit")}>
                  <input inputMode="decimal" className={inputCls} value={credit} onChange={(e) => setCredit(e.target.value)} />
                </Field>
              </div>
            )}
          </div>
          <div className="space-y-3">
            <div className="rounded-md border border-border bg-background p-3">
              <div className={`${labelCls} mb-2 flex items-center gap-1.5`}>
                <CalendarDays className="size-3.5" strokeWidth={1.5} /> Live preview · next periods
              </div>
              {preview.length === 0 ? (
                <p className="text-xs text-muted-foreground">Fix the highlighted fields to see the dates.</p>
              ) : (
                <table className="w-full text-xs tabular-nums">
                  <thead>
                    <tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                      <th className="py-1 font-medium">Service period</th>
                      <th className="py-1 font-medium">Issue</th>
                      <th className="py-1 font-medium">Due</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((p) => (
                      <tr key={p.start} className="border-t border-border/60">
                        <td className="py-1.5">{fmtRange(p.start, p.end)}</td>
                        <td className="py-1.5">{fmtDate(p.issue)}</td>
                        <td className="py-1.5 font-medium text-primary">{fmtDate(p.due)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            {first ? (
              <div className="rounded-md border border-border p-3 text-xs leading-relaxed">
                <div className={`${labelCls} mb-1.5`}>Proof for the first period</div>
                <div className="space-y-1.5">
                  <TermsProof period={first} timezone={state.settings.timezone} cutoffHour={state.settings.cutoffHour} />
                </div>
              </div>
            ) : null}
            <DemoNote>Changing terms never edits documents that already exist. No invoice is sent and no money moves.</DemoNote>
          </div>
        </div>
        <DialogFooter className="border-t border-border px-5 py-3">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={save}>
            Save terms
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

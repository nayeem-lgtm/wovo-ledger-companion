import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DemoNote, Field, PageHeader, Panel, Pick, Pill, inputCls } from "@/components/wovo/ui";
import { CYCLE_LABEL } from "@/lib/acct/data";
import { isValidDate } from "@/lib/acct/dates";
import { pageHead } from "@/lib/acct/head";
import { parseSearch } from "@/lib/acct/search";
import { useDemo } from "@/lib/acct/store";
import type { Anchor, Cycle, TermTemplate } from "@/lib/acct/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/accounting/settings")({
  validateSearch: parseSearch,
  head: () => pageHead("Accounting Settings", "Payment terms templates, tax codes, currencies and posting rules of the Accounting prototype."),
  component: SettingsPage,
});

interface ListCfg {
  key: string;
  title: string;
  note: string;
  locked?: string;
  grow: boolean;
}
const LISTS: ListCfg[] = [
  { key: "taxCodes", title: "Tax codes", note: "Tax is added separately on buyer invoices. Rate in percent.", locked: "code", grow: true },
  { key: "currencies", title: "Currencies & exchange rates", note: "Rate = units per 1 USD. Network data is imported in USD and converted to the partner currency.", locked: "code", grow: true },
  { key: "company", title: "Company info", note: "Fictional company details shown on document previews.", locked: "field", grow: false },
  { key: "entities", title: "Legal entities", note: "Documents are generated per legal entity.", locked: "id", grow: false },
  { key: "sequences", title: "Number sequences", note: "Prefixes used for new documents.", locked: "document", grow: false },
  { key: "mappings", title: "Posting mappings", note: "Conceptual double entry posted for each accounting event.", locked: "event", grow: false },
  { key: "categories", title: "Categories", note: "Reporting categories.", grow: true },
  { key: "campaigns", title: "Campaigns", note: "Campaigns as imported from the networks (read from the shared model).", locked: "name", grow: false },
  { key: "costCenters", title: "Cost centers", note: "Optional reporting dimension.", grow: true },
  { key: "bankAccounts", title: "Bank accounts", note: "Masked, fictional accounts for the reconciliation mock.", grow: true },
  { key: "paymentMethods", title: "Payment methods", note: "Display only. No payment is ever made.", grow: true },
];
const SECTIONS = [
  { id: "automation", title: "Automation & cutoff" },
  { id: "templates", title: "Payment terms templates" },
  ...LISTS.map((l) => ({ id: l.key, title: l.title })),
  { id: "roles", title: "Roles & permissions" },
];
const ROLES = [
  { area: "View accounting pages and reports", admin: true, finance: true, manager: true },
  { area: "Edit payment terms on profiles", admin: true, finance: true, manager: false },
  { area: "Generate drafts from the billing preview", admin: true, finance: true, manager: false },
  { area: "Review, approve and void documents", admin: true, finance: true, manager: false },
  { area: "Record simulated payments and memos", admin: true, finance: true, manager: false },
  { area: "Change accounting settings", admin: true, finance: false, manager: false },
];

function SettingsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { state, actions, can } = useDemo();
  const section = SECTIONS.find((s) => s.id === search.tab)?.id ?? "automation";
  const s = state.settings;
  const off = !can.settings;
  const list = LISTS.find((l) => l.key === section);
  const rows = list ? (s.lists[list.key] ?? []) : [];
  const cols = rows[0] ? Object.keys(rows[0]) : [];
  const setTpl = (id: string, patch: Partial<TermTemplate>) =>
    actions.updateSettings({ templates: s.templates.map((t) => { if (t.id !== id) return t; const n = { ...t, ...patch }; return { ...n, name: `${CYCLE_LABEL[n.cycle]} · Net ${n.netDays}${n.anchor === "period_end" ? " (period end)" : ""}` }; }) }, "Payment terms template updated");

  return (
    <div>
      <PageHeader title="Accounting Settings" subtitle="Configuration of the prototype. Changes are saved in this browser only." actions={<Pill tone={off ? "warning" : "success"}>{off ? "Read-only for this role" : "Admin · can edit"}</Pill>} />
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="rounded-md border border-border bg-card p-2">
          <ul className="grid grid-cols-2 gap-0.5 lg:grid-cols-1">
            {SECTIONS.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  aria-current={section === x.id ? "page" : undefined}
                  onClick={() => void navigate({ to: ".", search: (prev) => ({ ...prev, tab: x.id }), replace: true })}
                  className={cn("w-full rounded-md px-2.5 py-1.5 text-left text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring", section === x.id ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground")}
                >
                  {x.title}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-3">
          {off ? <DemoNote>{can.reason}. Switch the role in the top bar to Admin to edit. This is a prototype label, not real authorization.</DemoNote> : null}
          {section === "automation" ? (
            <Panel title="Automation & cutoff">
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Timezone" hint="Periods close at the cutoff in this timezone.">
                  <Pick label="Timezone" disabled={off} value={s.timezone} onChange={(v) => actions.updateSettings({ timezone: v }, `Billing timezone set to ${v}`)} options={["America/New_York", "America/Chicago", "America/Los_Angeles", "Europe/Amsterdam", "UTC"].map((z) => ({ value: z, label: z }))} />
                </Field>
                <Field label="Cutoff hour" hint="The day after the period ends.">
                  <Pick label="Cutoff hour" disabled={off} value={String(s.cutoffHour)} onChange={(v) => actions.updateSettings({ cutoffHour: Number(v) }, `Cutoff hour set to ${v}:00`)} options={[0, 3, 6, 9, 12].map((h) => ({ value: String(h), label: `${String(h).padStart(2, "0")}:00` }))} />
                </Field>
                <Field label="Bi-weekly anchor" hint="First day of a 14-day period.">
                  <input type="date" disabled={off} className={inputCls} value={s.biweeklyAnchor} onChange={(e) => isValidDate(e.target.value) && actions.updateSettings({ biweeklyAnchor: e.target.value }, "Bi-weekly anchor changed")} />
                </Field>
              </div>
              <ul className="mt-4 list-disc space-y-1 pl-4 text-sm text-muted-foreground">
                <li>Weekly: Monday to Sunday. Bi-weekly: 14 days from the anchor. Twice monthly: 1–15 and 16–month end. Monthly: first to last day.</li>
                <li>Only closed periods are ready. Open periods are previewed but cannot be generated.</li>
                <li>A period is skipped when a linked network's last sync does not cover its cutoff.</li>
                <li>Billing frequency and net days are separate settings. Net days never change the period.</li>
              </ul>
            </Panel>
          ) : null}

          {section === "templates" ? (
            <Panel
              title="Payment terms templates"
              action={
                <Button size="xs" variant="outline" className="border-border bg-transparent" disabled={off} onClick={() => actions.updateSettings({ templates: [...s.templates, { id: `t${Date.now()}`, name: "Monthly · Net 30", cycle: "monthly", netDays: 30, anchor: "issue_date" }] }, "Payment terms template added")}>
                  <Plus strokeWidth={1.5} /> Add template
                </Button>
              }
              bodyClassName="p-0"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-[10px] font-mono uppercase tracking-[0.1em] text-muted-foreground">
                      <th className="px-3 py-2 font-medium">Template</th>
                      <th className="px-3 py-2 font-medium">Billing frequency</th>
                      <th className="px-3 py-2 font-medium">Net days</th>
                      <th className="px-3 py-2 font-medium">Due-date anchor</th>
                      <th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {s.templates.map((t) => (
                      <tr key={t.id} className="border-b border-border/60 last:border-0">
                        <td className="px-3 py-1.5 font-medium">{t.name}</td>
                        <td className="w-44 px-3 py-1.5"><Pick label={`${t.name} frequency`} disabled={off} value={t.cycle} onChange={(v) => setTpl(t.id, { cycle: v as Cycle })} options={(Object.keys(CYCLE_LABEL) as Cycle[]).map((c) => ({ value: c, label: CYCLE_LABEL[c] }))} /></td>
                        <td className="w-28 px-3 py-1.5"><input aria-label={`${t.name} net days`} disabled={off} inputMode="numeric" className={inputCls} value={String(t.netDays)} onChange={(e) => { const n = Number(e.target.value); if (Number.isInteger(n) && n >= 0 && n <= 180) setTpl(t.id, { netDays: n }); }} /></td>
                        <td className="w-40 px-3 py-1.5"><Pick label={`${t.name} anchor`} disabled={off} value={t.anchor} onChange={(v) => setTpl(t.id, { anchor: v as Anchor })} options={[{ value: "issue_date", label: "Issue date" }, { value: "period_end", label: "Period end" }]} /></td>
                        <td className="px-3 py-1.5 text-right"><Button size="icon-xs" variant="ghost" aria-label={`Delete ${t.name}`} disabled={off || s.templates.length <= 1} onClick={() => actions.updateSettings({ templates: s.templates.filter((x) => x.id !== t.id) }, "Payment terms template removed")}><Trash2 strokeWidth={1.5} /></Button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">Templates only prefill the terms editor on a profile. Editing a template does not change any partner.</p>
            </Panel>
          ) : null}

          {list ? (
            <Panel
              title={list.title}
              action={
                list.grow ? (
                  <Button size="xs" variant="outline" className="border-border bg-transparent" disabled={off || cols.length === 0} onClick={() => actions.setList(list.key, [...rows, Object.fromEntries(cols.map((c) => [c, ""]))])}>
                    <Plus strokeWidth={1.5} /> Add row
                  </Button>
                ) : undefined
              }
              bodyClassName="p-0"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-[10px] font-mono uppercase tracking-[0.1em] text-muted-foreground">
                      {cols.map((c) => <th key={c} className="px-3 py-2 font-medium">{c}</th>)}
                      {list.grow ? <th className="px-3 py-2" /> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => {
                      const seeded = Boolean(list.locked && r[list.locked]);
                      return (
                        <tr key={i} className="border-b border-border/60 last:border-0">
                          {cols.map((c) => (
                            <td key={c} className="px-3 py-1.5">
                              {c === list.locked && seeded && !list.grow ? (
                                <span className="font-medium">{r[c]}</span>
                              ) : (
                                <input aria-label={`${list.title} row ${i + 1} ${c}`} disabled={off || (c === list.locked && list.key !== "categories" && ["USD", "NONE", "VAT21"].includes(r[c] ?? ""))} className={inputCls} value={r[c] ?? ""} maxLength={80} onChange={(e) => actions.setList(list.key, rows.map((x, j) => (j === i ? { ...x, [c]: e.target.value } : x)))} />
                              )}
                            </td>
                          ))}
                          {list.grow ? (
                            <td className="px-3 py-1.5 text-right">
                              <Button size="icon-xs" variant="ghost" aria-label={`Delete row ${i + 1}`} disabled={off || ["USD", "EUR", "CAD", "NONE", "VAT21"].includes(r[list.locked ?? ""] ?? "")} onClick={() => actions.setList(list.key, rows.filter((_, j) => j !== i))}><Trash2 strokeWidth={1.5} /></Button>
                            </td>
                          ) : null}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
                {list.note}
                {list.key === "sequences" ? ` Next numbers: INV-${state.seq.inv}, BILL-${String(state.seq.bill).padStart(4, "0")}, CM-${String(state.seq.memo).padStart(4, "0")}, JE-${String(state.seq.je).padStart(4, "0")}.` : ""}
              </p>
            </Panel>
          ) : null}

          {section === "roles" ? (
            <Panel title="Roles & permissions" bodyClassName="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-[10px] font-mono uppercase tracking-[0.1em] text-muted-foreground">
                    <th className="px-4 py-2 font-medium">Capability</th>
                    <th className="px-3 py-2 font-medium">Admin</th>
                    <th className="px-3 py-2 font-medium">Finance review</th>
                    <th className="px-3 py-2 font-medium">Manager (read)</th>
                  </tr>
                </thead>
                <tbody>
                  {ROLES.map((r) => (
                    <tr key={r.area} className="border-b border-border/60 last:border-0">
                      <td className="px-4 py-2">{r.area}</td>
                      {[r.admin, r.finance, r.manager].map((v, i) => <td key={i} className="px-3 py-2">{v ? <Pill tone="success">Allowed</Pill> : <Pill>Read-only</Pill>}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="border-t border-border p-3">
                <DemoNote>Role labels only switch which buttons are enabled in this prototype. There is no sign-in and no real authorization. You are viewing as: {state.role}.</DemoNote>
              </div>
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}

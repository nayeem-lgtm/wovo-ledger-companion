import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Check } from "lucide-react";

import { FinanceTab, LinkedNetworks, Metrics, NotesPanel } from "@/components/wovo/partner-profile";
import { TermsCard } from "@/components/wovo/terms";
import { KV, Panel, Pick, Pill, TabBar } from "@/components/wovo/ui";
import { BUYER_STAGES, CAMPAIGNS, NETWORKS, STAFF } from "@/lib/acct/data";
import { entityName } from "@/lib/acct/engine";
import { pageHead } from "@/lib/acct/head";
import { parseSearch } from "@/lib/acct/search";
import { useDemo } from "@/lib/acct/store";
import type { Buyer } from "@/lib/acct/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/buyers/$id")({
  validateSearch: parseSearch,
  head: () => pageHead("Buyer profile", "Buyer profile with payment terms and finance history, on fictional demo data."),
  component: BuyerDetail,
});

const TABS = ["overview", "contact", "docs", "notes", "finance"] as const;
type Tab = (typeof TABS)[number];
const VERTICALS = ["Solar", "Insurance", "Health", "Finance", "Home services", "Energy (EU)", "Legal"];

function BuyerDetail() {
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { state, actions, can } = useDemo();
  const b = state.buyers.find((x) => x.id === id);
  if (!b) {
    return (
      <Panel>
        <p className="text-sm">This buyer does not exist in the demo.</p>
        <Link to="/buyers" className="mt-2 inline-block text-sm text-primary hover:underline">Back to all buyers</Link>
      </Panel>
    );
  }
  const tab: Tab = TABS.find((t) => t === search.tab) ?? "overview";
  const set = (patch: Partial<Buyer>, text: string) => actions.updateBuyer(b.id, patch, text);

  return (
    <div>
      <Link to="/buyers" className="mb-1 inline-flex items-center gap-1 rounded-sm font-mono text-[10px] uppercase tracking-[1.5px] text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring">
        <ArrowLeft className="size-3.5" strokeWidth={1.5} /> All Buyers
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold leading-8 tracking-[-0.6px]">{b.name}</h1>
        <Pill tone={b.billingType === "prepaid" ? "info" : "neutral"}>{b.billingType === "prepaid" ? "Prepaid" : "Postpaid"}</Pill>
        <span className="text-sm text-muted-foreground">{b.legalName} · {entityName(state, b.entityId)}</span>
      </div>

      <Panel title="Funnel stage" className="mb-6">
        <ol className="grid grid-cols-3 gap-2 md:grid-cols-6">
          {BUYER_STAGES.map((s, i) => (
            <li key={s}>
              <button
                type="button"
                disabled={!can.edit}
                aria-current={i === b.stage ? "step" : undefined}
                onClick={() => set({ stage: i }, `Funnel stage set to ${s}`)}
                className={cn(
                  "flex h-8 w-full items-center justify-center gap-1.5 rounded-md border text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed",
                  i < b.stage && "border-primary/30 bg-primary/10 text-primary",
                  i === b.stage && "border-primary bg-primary font-medium text-primary-foreground",
                  i > b.stage && "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {i < b.stage ? <Check className="size-3" strokeWidth={2} /> : null}
                {s}
              </button>
            </li>
          ))}
        </ol>
      </Panel>

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Panel title="Owner · account manager" className="h-full">
          <Pick label="Account manager" value={b.ownerId} disabled={!can.edit} onChange={(v) => set({ ownerId: v }, "Account manager changed")} options={STAFF.filter((s) => s.team === "buyer").map((s) => ({ value: s.id, label: s.name }))} />
          <p className="mt-2 text-xs text-muted-foreground">{STAFF.find((s) => s.id === b.ownerId)?.title ?? "Account manager"}</p>
        </Panel>
        <Panel title="Vertical" className="h-full">
          <Pick label="Vertical" value={b.vertical} disabled={!can.edit} onChange={(v) => set({ vertical: v }, `Vertical set to ${v}`)} options={VERTICALS.map((v) => ({ value: v, label: v }))} />
        </Panel>
        <Panel title="Billing type" className="h-full">
          <Pick label="Billing type" value={b.billingType} disabled={!can.edit} onChange={(v) => set({ billingType: v as Buyer["billingType"] }, `Billing type set to ${v}`)} options={[{ value: "postpaid", label: "Postpaid · invoiced after the period" }, { value: "prepaid", label: "Prepaid · draws down a deposit" }]} />
          <p className="mt-2 text-xs text-muted-foreground">{b.billingType === "prepaid" ? "Prepaid buyers are skipped by invoice generation." : "Invoices are generated when a period closes."}</p>
        </Panel>
        <TermsCard partner={b} />
      </div>

      <Metrics partner={b} />

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel bodyClassName="p-0">
          <div className="px-4 pt-4">
            <TabBar
              value={tab}
              onChange={(v) => void navigate({ to: ".", search: (prev) => ({ ...prev, tab: v }), replace: true })}
              tabs={[{ value: "overview", label: "Overview" }, { value: "contact", label: "Contact" }, { value: "docs", label: "Docs" }, { value: "notes", label: "Notes" }, { value: "finance", label: "Finance" }]}
            />
          </div>
          <div className="p-4 text-sm">
            {tab === "overview" ? (
              <div>
                <KV k="Vertical">{b.vertical}</KV>
                <KV k="Stage">{BUYER_STAGES[b.stage] ?? "—"}</KV>
                <KV k="Invoice delivery">{b.deliveryMethod}</KV>
                <div className="mt-3 text-[10px] font-medium font-mono uppercase tracking-[0.1em] text-muted-foreground">Campaigns</div>
                <ul className="mt-1">
                  {CAMPAIGNS.filter((c) => c.buyerId === b.id).map((c) => (
                    <li key={c.id} className="flex justify-between border-b border-border/60 py-1.5 last:border-0">
                      <span>{c.name}</span>
                      <span className="text-muted-foreground">{NETWORKS[c.network].name} · {c.trafficType}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {tab === "contact" ? (
              <div>
                <KV k="Finance contact">{b.contact.name}</KV>
                <KV k="Email">{b.contact.email}</KV>
                <KV k="Phone">{b.contact.phone}</KV>
                <KV k="Billing address">{b.address}</KV>
              </div>
            ) : null}
            {tab === "docs" ? (
              <ul>
                {b.paperwork.map((d) => (
                  <li key={d.name} className="flex items-center justify-between border-b border-border/60 py-1.5 last:border-0">
                    <span>{d.name}</span>
                    <Pill tone={d.status === "Missing" ? "danger" : d.status === "In review" ? "warning" : "success"}>{d.status}</Pill>
                  </li>
                ))}
              </ul>
            ) : null}
            {tab === "notes" ? <NotesPanel partner={b} embedded /> : null}
            {tab === "finance" ? <FinanceTab partner={b} /> : null}
          </div>
        </Panel>
        <div className="space-y-6">
          <LinkedNetworks partner={b} />
          <NotesPanel partner={b} />
        </div>
      </div>
    </div>
  );
}

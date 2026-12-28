import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { FinanceTab, LinkedNetworks, Metrics, NotesPanel } from "@/components/wovo/partner-profile";
import { TermsCard } from "@/components/wovo/terms";
import { Panel, Pick, Pill, TabBar, TierTag } from "@/components/wovo/ui";
import { STAFF } from "@/lib/acct/data";
import { entityName } from "@/lib/acct/engine";
import { pageHead } from "@/lib/acct/head";
import { parseSearch } from "@/lib/acct/search";
import { useDemo } from "@/lib/acct/store";
import type { Publisher } from "@/lib/acct/types";

export const Route = createFileRoute("/publishers/$id")({
  validateSearch: parseSearch,
  head: () => pageHead("Publisher profile", "Publisher profile with payment terms and finance history, on fictional demo data."),
  component: PublisherDetail,
});

const TABS = ["basis", "address", "promo", "finance"] as const;
type Tab = (typeof TABS)[number];

function PublisherDetail() {
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { state, actions, can } = useDemo();
  const p = state.publishers.find((x) => x.id === id);
  if (!p) {
    return (
      <Panel>
        <p className="text-sm">This publisher does not exist in the demo.</p>
        <Link to="/publishers" className="mt-2 inline-block text-sm text-primary hover:underline">Back to publishers</Link>
      </Panel>
    );
  }
  const tab: Tab = TABS.find((t) => t === search.tab) ?? "basis";
  const set = (patch: Partial<Publisher>, text: string) => actions.updatePublisher(p.id, patch, text);

  return (
    <div>
      <Link to="/publishers" className="mb-1 inline-flex items-center gap-1 rounded-sm font-mono text-[10px] uppercase tracking-[1.5px] text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring">
        <ArrowLeft className="size-3.5" strokeWidth={1.5} /> Publishers
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold leading-8 tracking-[-0.6px]">{p.name}</h1>
        <Pill tone={p.status === "Active" ? "success" : p.status === "Paused" ? "danger" : "warning"}>{p.status}</Pill>
        <TierTag tier={p.tier} />
        {p.complianceHold ? <Pill tone="danger">Compliance hold</Pill> : null}
        <span className="text-sm text-muted-foreground">{p.legalName} · {entityName(state, p.entityId)}</span>
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Panel title="Status" className="h-full">
          <Pick label="Publisher status" value={p.status} disabled={!can.edit} onChange={(v) => set({ status: v as Publisher["status"] }, `Status set to ${v}`)} options={["Active", "Paused", "Pending"].map((s) => ({ value: s, label: s }))} />
          <p className="mt-2 text-xs text-muted-foreground">Status is set by the affiliate team. It does not change billing on its own.</p>
        </Panel>
        <Panel title="Active tier" className="h-full">
          <Pick label="Active tier" value={p.tier} disabled={!can.edit} onChange={(v) => set({ tier: v as Publisher["tier"] }, `Tier manually assigned: ${v}`)} options={["Platinum", "Gold", "Silver", "Bronze"].map((s) => ({ value: s, label: s }))} />
          <p className="mt-2 text-xs text-muted-foreground">Manually assigned.</p>
        </Panel>
        <Panel title="Affiliate manager" className="h-full">
          <Pick label="Affiliate manager" value={p.managerId} disabled={!can.edit} onChange={(v) => set({ managerId: v }, "Affiliate manager changed")} options={STAFF.filter((s) => s.team === "affiliate").map((s) => ({ value: s.id, label: s.name }))} />
          <p className="mt-2 text-xs text-muted-foreground">{STAFF.find((s) => s.id === p.managerId)?.title ?? "Dedicated manager"}</p>
        </Panel>
        <TermsCard partner={p} />
      </div>

      <Metrics partner={p} />

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <LinkedNetworks partner={p} />
          <Panel bodyClassName="p-0">
            <div className="px-4 pt-4">
              <TabBar
                value={tab}
                onChange={(v) => void navigate({ to: ".", search: (prev) => ({ ...prev, tab: v }), replace: true })}
                tabs={[{ value: "basis", label: "Basis" }, { value: "address", label: "Mailing address" }, { value: "promo", label: "Promotional" }, { value: "finance", label: "Finance" }]}
              />
            </div>
            <div className="p-4 text-sm">
              {tab === "basis" ? (
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div><dt className="text-muted-foreground">Commercial basis</dt><dd>{p.basis}</dd></div>
                  <div><dt className="text-muted-foreground">Legal name</dt><dd>{p.legalName}</dd></div>
                  <div><dt className="text-muted-foreground">Finance contact</dt><dd>{p.contact.name} · {p.contact.email}</dd></div>
                  <div><dt className="text-muted-foreground">Phone</dt><dd>{p.contact.phone}</dd></div>
                </dl>
              ) : null}
              {tab === "address" ? <p>{p.legalName}<br />{p.address}</p> : null}
              {tab === "promo" ? <p>{p.promo}</p> : null}
              {tab === "finance" ? <FinanceTab partner={p} /> : null}
            </div>
          </Panel>
        </div>
        <NotesPanel partner={p} />
      </div>
    </div>
  );
}

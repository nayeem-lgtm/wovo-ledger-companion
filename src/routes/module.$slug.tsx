import { Link, createFileRoute } from "@tanstack/react-router";
import { Lock } from "lucide-react";

import { MODULE_TITLES } from "@/components/wovo/shell";
import { PageHeader, Panel, Pill } from "@/components/wovo/ui";
import { pageHead } from "@/lib/acct/head";

export const Route = createFileRoute("/module/$slug")({
  head: () => pageHead("Existing Wovo module", "Read-only placeholder for an existing Wovo module in the Accounting prototype."),
  component: ModulePage,
});

function ModulePage() {
  const { slug } = Route.useParams();
  const title = MODULE_TITLES[slug] ?? "Wovo module";
  const link = "rounded-md border border-border px-3 py-1.5 text-xs hover:bg-accent focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring";
  return (
    <div>
      <PageHeader title={title} subtitle="Read-only demo placeholder" />
      <Panel>
        <div className="flex flex-col items-start gap-3 py-6">
          <Pill tone="info"><Lock className="mr-1 size-3" strokeWidth={1.5} /> Existing Wovo module – unchanged</Pill>
          <p className="max-w-xl text-sm text-muted-foreground">
            This module already exists in Wovo and is not part of the Accounting prototype. It is shown here only so the navigation matches the product. Nothing on this page reads from or writes to a live system.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link to="/" className={link}>Accounting overview</Link>
            <Link to="/publishers" className={link}>Publishers</Link>
            <Link to="/buyers" className={link}>All Buyers</Link>
          </div>
        </div>
      </Panel>
    </div>
  );
}

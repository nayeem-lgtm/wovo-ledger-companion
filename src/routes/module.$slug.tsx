import { createFileRoute } from "@tanstack/react-router";

import { OpsModule } from "@/components/wovo/ops";
import { MODULE_TITLES } from "@/components/wovo/shell";
import { pageHead } from "@/lib/acct/head";

export const Route = createFileRoute("/module/$slug")({
  head: () => pageHead("Wovo operations (demo)", "Read-only demo layout of an existing Wovo module, built on a dated snapshot and fictional rows."),
  component: ModulePage,
});

function ModulePage() {
  const { slug } = Route.useParams();
  // Keyed so filters reset when moving between modules.
  return <OpsModule key={slug} slug={slug} title={MODULE_TITLES[slug] ?? "Wovo module"} />;
}

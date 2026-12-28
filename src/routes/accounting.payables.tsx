import { createFileRoute } from "@tanstack/react-router";

import { LedgerPage } from "@/components/wovo/ledger-page";
import { parseSearch } from "@/lib/acct/search";

export const Route = createFileRoute("/accounting/payables")({
  validateSearch: parseSearch,
  head: () => ({
    meta: [
      { title: "Publisher / Payables · Wovo Accounting (demo)" },
      { name: "description", content: "Publisher / Payables in the Wovo Accounting prototype, on fictional data." },
      { property: "og:title", content: "Publisher / Payables · Wovo Accounting (demo)" },
      { property: "og:description", content: "Publisher / Payables in the Wovo Accounting prototype, on fictional data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <LedgerPage side="AP" search={search} setSearch={(patch) => void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true })} />;
}

import { Link, useRouterState } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeftRight,
  BadgeCheck,
  Ban,
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  FileMinus2,
  FileSearch,
  FileText,
  Filter,
  Gauge,
  Heart,
  Landmark,
  LayoutDashboard,
  LineChart,
  Menu,
  Monitor,
  Moon,
  Palette,
  Receipt,
  RefreshCw,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Sun,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { DEMO_USER, NETWORKS, NETWORK_IDS } from "@/lib/acct/data";
import { fmtShort, isValidDate } from "@/lib/acct/dates";
import { exceptions } from "@/lib/acct/exceptions";
import { useDemo } from "@/lib/acct/store";
import type { Role } from "@/lib/acct/types";
import { useTheme, type ThemePref } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { Pick, Pill, inputCls } from "./ui";

type StaticPath =
  | "/"
  | "/publishers"
  | "/buyers"
  | "/accounting/payables"
  | "/accounting/receivables"
  | "/accounting/aging"
  | "/accounting/transactions"
  | "/accounting/bank"
  | "/accounting/credits"
  | "/accounting/reports"
  | "/accounting/settings";

type NavItem = { label: string; sub?: string; icon: LucideIcon } & ({ to: StaticPath } | { slug: string });

const GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Affiliates",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, slug: "affiliate-dashboard" },
      { label: "Performance", icon: LineChart, slug: "performance" },
      { label: "Publishers", icon: Users, to: "/publishers" },
      { label: "Blacklisted", icon: Ban, slug: "blacklisted" },
    ],
  },
  {
    title: "Advertiser",
    items: [
      { label: "Dashboard", icon: Gauge, slug: "advertiser-dashboard" },
      { label: "Buyer Funnel", icon: Filter, slug: "buyer-funnel" },
      { label: "All Buyers", icon: Building2, to: "/buyers" },
      { label: "Team Performance", icon: BarChart3, slug: "team-performance" },
      { label: "Wishlist", icon: Heart, slug: "wishlist" },
      { label: "Paperwork Review", icon: FileSearch, slug: "paperwork-review" },
      { label: "Escalations", icon: AlertTriangle, slug: "escalations" },
      { label: "Creative Hub", icon: Palette, slug: "creative-hub" },
    ],
  },
  {
    title: "Accounting",
    items: [
      { label: "Overview", icon: Wallet, to: "/" },
      { label: "Publisher / Payables", sub: "Payouts & Bills", icon: Receipt, to: "/accounting/payables" },
      { label: "Buyer / Receivables", sub: "Invoices", icon: FileText, to: "/accounting/receivables" },
      { label: "Aging & Collections", icon: CalendarClock, to: "/accounting/aging" },
      { label: "Transactions", icon: ArrowLeftRight, to: "/accounting/transactions" },
      { label: "Bank reconciliation", icon: Landmark, to: "/accounting/bank" },
      { label: "Credit Memos & Adjustments", icon: FileMinus2, to: "/accounting/credits" },
      { label: "Reports", icon: BarChart3, to: "/accounting/reports" },
      { label: "Accounting Settings", icon: SlidersHorizontal, to: "/accounting/settings" },
    ],
  },
  { title: "System", items: [{ label: "Settings", icon: Settings, slug: "settings" }] },
];

export const MODULE_TITLES: Record<string, string> = {
  "affiliate-dashboard": "Affiliates · Dashboard",
  performance: "Affiliates · Performance",
  blacklisted: "Affiliates · Blacklisted",
  "advertiser-dashboard": "Advertiser · Dashboard",
  "buyer-funnel": "Advertiser · Buyer Funnel",
  "team-performance": "Advertiser · Team Performance",
  wishlist: "Advertiser · Wishlist",
  "paperwork-review": "Advertiser · Paperwork Review",
  escalations: "Advertiser · Escalations",
  "creative-hub": "Advertiser · Creative Hub",
  settings: "System · Settings",
};

function Wordmark() {
  return (
    <Link to="/" className="flex items-center gap-2 rounded-md focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring" aria-label="Wovo, Accounting overview">
      <svg viewBox="0 0 64 64" className="size-6" aria-hidden="true">
        <rect width="64" height="64" rx="12" className="fill-card" />
        <path d="M12 20l8 26 12-18 12 18 8-26" fill="none" className="stroke-primary" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-[17px] font-semibold lowercase tracking-tight">wovo</span>
    </Link>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const isActive = (item: NavItem) => {
    if ("slug" in item) return path === `/module/${item.slug}`;
    if (item.to === "/") return path === "/";
    return path === item.to || path.startsWith(`${item.to}/`);
  };
  const row = (active: boolean) =>
    cn(
      "flex min-h-8 items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring",
      active ? "bg-sidebar-accent font-medium text-sidebar-foreground" : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
    );
  return (
    <nav aria-label="Main" className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
      {GROUPS.map((g) => (
        <div key={g.title}>
          <div className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">{g.title}</div>
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const active = isActive(item);
              const inner = (
                <>
                  <item.icon className={cn("size-4 shrink-0", active && "text-primary")} strokeWidth={1.5} />
                  <span className="min-w-0">
                    <span className="block leading-tight">{item.label}</span>
                    {item.sub ? <span className="block truncate text-[10px] font-normal text-muted-foreground">{item.sub}</span> : null}
                  </span>
                </>
              );
              return (
                <li key={item.label + g.title}>
                  {"slug" in item ? (
                    <Link to="/module/$slug" params={{ slug: item.slug }} className={row(active)} aria-current={active ? "page" : undefined} {...(onNavigate ? { onClick: onNavigate } : {})}>
                      {inner}
                    </Link>
                  ) : (
                    <Link to={item.to} className={row(active)} aria-current={active ? "page" : undefined} {...(onNavigate ? { onClick: onNavigate } : {})}>
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SyncStatus() {
  const { state, actions } = useDemo();
  return (
    <div className="border-t border-sidebar-border px-4 py-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">Sync · simulated</span>
        <button
          type="button"
          onClick={() => {
            actions.syncNow();
            toast.success("Simulated sync completed", { description: "No network was contacted." });
          }}
          className="inline-flex items-center gap-1 rounded-sm text-[10px] text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
        >
          <RefreshCw className="size-3" strokeWidth={1.5} /> Sync now
        </button>
      </div>
      <ul className="space-y-1.5">
        {NETWORK_IDS.map((n) => {
          const s = state.sync[n];
          return (
            <li key={n} className="flex items-center justify-between gap-2 text-[11px]">
              <span className="flex items-center gap-2">
                <span className={cn("size-1.5 rounded-full", s.stale ? "bg-warning" : "bg-primary")} aria-hidden="true" />
                {NETWORKS[n].name}
              </span>
              <span className={cn("tabular-nums", s.stale ? "text-warning" : "text-muted-foreground")}>
                {s.stale ? `Stale · ${fmtShort(s.lastSync)}` : `Synced ${fmtShort(state.asOf)} 06:00`}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 shrink-0 items-center border-b border-sidebar-border px-4">
        <Wordmark />
      </div>
      <NavList {...(onNavigate ? { onNavigate } : {})} />
      <SyncStatus />
    </div>
  );
}

const ROLE_LABEL: Record<Role, string> = { admin: "Admin", finance: "Finance review", manager: "Manager (read-only)" };

function ThemeMenu() {
  const { pref, resolved, setPref } = useTheme();
  const Icon = pref === "system" ? Monitor : resolved === "dark" ? Moon : Sun;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Theme: ${pref}`}>
          <Icon strokeWidth={1.5} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36 border-border">
        <DropdownMenuRadioGroup value={pref} onValueChange={(v) => setPref(v as ThemePref)}>
          <DropdownMenuRadioItem value="dark" className="text-xs">Dark</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="light" className="text-xs">Light</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system" className="text-xs">System</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const { state, actions } = useDemo();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const section = path === "/" || path.startsWith("/accounting") ? "Accounting" : path.startsWith("/publishers") ? "Affiliates" : path.startsWith("/buyers") ? "Advertiser" : (MODULE_TITLES[path.replace("/module/", "")]?.split(" · ")[0] ?? "Wovo");
  const items = exceptions(state);

  return (
    <header className="sticky top-0 z-30 flex h-14 print:hidden shrink-0 items-center gap-3 border-b border-border bg-background px-4 lg:px-6">
      <Button variant="ghost" size="icon-sm" className="lg:hidden" onClick={onMenu} aria-label="Open navigation">
        <Menu strokeWidth={1.5} />
      </Button>
      <div className="flex min-w-0 items-center gap-2">
        <span className="truncate text-[13px] font-medium">Wovo • {section}</span>
        <Pill tone="warning">DEMO · fictional data</Pill>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <label className="hidden items-center gap-1.5 text-[11px] text-muted-foreground md:flex">
          Demo date
          <input
            type="date"
            aria-label="Demo as-of date"
            value={state.asOf}
            min="2026-12-01"
            max="2027-03-31"
            onChange={(e) => {
              if (isValidDate(e.target.value) && e.target.value >= "2026-12-01" && e.target.value <= "2027-03-31") actions.setAsOf(e.target.value);
            }}
            className={cn(inputCls, "w-[132px]")}
          />
        </label>
        <div className="hidden w-[168px] sm:block">
          <Pick
            label="Prototype role"
            value={state.role}
            onChange={(v) => actions.setRole(v as Role)}
            options={(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: `Role: ${ROLE_LABEL[r]}` }))}
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          className="hidden border-border bg-transparent md:inline-flex"
          onClick={() => {
            actions.reset();
            toast.success("Demo reset", { description: "All data is back to the seeded state." });
          }}
        >
          <RotateCcw strokeWidth={1.5} /> Reset demo
        </Button>
        <ThemeMenu />
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="relative" aria-label={`Notifications, ${items.length} open`}>
              <Bell strokeWidth={1.5} />
              {items.length ? <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-destructive" /> : null}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 border-border p-0">
            <div className="border-b border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Exceptions · {items.length}</div>
            <ul className="max-h-80 overflow-y-auto">
              {items.length === 0 ? <li className="px-3 py-4 text-xs text-muted-foreground">Nothing needs attention.</li> : null}
              {items.map((x) => (
                <li key={x.id} className="border-b border-border/60 px-3 py-2 last:border-0">
                  <div className="text-xs font-medium">{x.title}</div>
                  <div className="text-[11px] text-muted-foreground">{x.detail}</div>
                </li>
              ))}
            </ul>
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" aria-label="Account" className="flex size-8 items-center justify-center rounded-full border border-border bg-card text-[11px] font-semibold focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring">
              AM
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64 space-y-3 border-border p-3 text-xs">
            <div>
              <div className="font-medium">{DEMO_USER}</div>
              <div className="text-muted-foreground">Fictional user · alex.morgan@wovo.example</div>
            </div>
            <div className="flex items-center gap-1.5">
              <BadgeCheck className="size-3.5 text-primary" strokeWidth={1.5} />
              Viewing as {ROLE_LABEL[state.role]}
            </div>
            <div className="space-y-2 md:hidden">
              <input type="date" aria-label="Demo as-of date" value={state.asOf} min="2026-12-01" max="2027-03-31" onChange={(e) => isValidDate(e.target.value) && actions.setAsOf(e.target.value)} className={inputCls} />
              <Pick label="Prototype role" value={state.role} onChange={(v) => actions.setRole(v as Role)} options={(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: `Role: ${ROLE_LABEL[r]}` }))} />
              <Button variant="outline" size="sm" className="w-full border-border bg-transparent" onClick={() => { actions.reset(); toast.success("Demo reset"); }}>
                <RotateCcw strokeWidth={1.5} /> Reset demo
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">Roles only change labels and which buttons are enabled. This prototype has no real sign-in or authorization.</p>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="app-root min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r border-sidebar-border lg:block print:hidden">
        <SidebarBody />
      </aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-60 border-sidebar-border p-0 sm:max-w-60">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Wovo modules</SheetDescription>
          <SidebarBody onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="flex min-h-screen min-w-0 flex-col lg:pl-60 print:pl-0">
        <TopBar onMenu={() => setOpen(true)} />
        <main className="min-w-0 flex-1 p-4 lg:p-6 print:p-0">{children}</main>
      </div>
    </div>
  );
}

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
import { fmtDate, fmtShort, isValidDate } from "@/lib/acct/dates";
import { exceptions } from "@/lib/acct/exceptions";
import { useDemo } from "@/lib/acct/store";
import type { Role } from "@/lib/acct/types";
import { useTheme, type ThemePref } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { Pick, inputCls, labelCls } from "./ui";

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

type NavItem = { label: string; icon: LucideIcon } & ({ to: StaticPath } | { slug: string });

const GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Affiliates",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, slug: "affiliate-dashboard" },
      { label: "Performance", icon: LineChart, slug: "performance" },
      { label: "Publishers", icon: Users, to: "/publishers" },
      { label: "Wishlist", icon: Heart, slug: "affiliate-wishlist" },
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
      { label: "Publisher Payables", icon: Receipt, to: "/accounting/payables" },
      { label: "Buyer Receivables", icon: FileText, to: "/accounting/receivables" },
      { label: "Aging & Collections", icon: CalendarClock, to: "/accounting/aging" },
      { label: "Transactions", icon: ArrowLeftRight, to: "/accounting/transactions" },
      { label: "Bank Reconciliation", icon: Landmark, to: "/accounting/bank" },
      { label: "Credit Memos", icon: FileMinus2, to: "/accounting/credits" },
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
  "affiliate-wishlist": "Affiliates · Affiliate Wishlist",
  wishlist: "Advertiser · Advertiser Wishlist",
  "paperwork-review": "Advertiser · Paperwork Review",
  escalations: "Advertiser · Escalations",
  "creative-hub": "Advertiser · Creative Hub",
  settings: "System · Settings",
};

export function WovoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="wovo-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--brand-from)" />
          <stop offset="1" stopColor="var(--brand-to)" />
        </linearGradient>
      </defs>
      <path d="M6 10l7 20 7-14 7 14 7-20" fill="none" stroke="url(#wovo-mark)" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Wordmark() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-md focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring" aria-label="Wovo, Accounting overview">
      <WovoMark className="size-10" />
      <span className="text-base font-medium">Wovo</span>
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
      "group flex h-8 items-center gap-2.5 rounded-md px-3 py-1.5 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring",
      active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
    );
  return (
    <nav aria-label="Main" className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 pb-4">
      {GROUPS.map((g) => (
        <div key={g.title}>
          <div className={cn(labelCls, "mb-2 px-3")}>{g.title}</div>
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const active = isActive(item);
              const inner = (
                <>
                  <item.icon className={cn("size-4 shrink-0", active && "text-primary")} strokeWidth={1.5} />
                  <span className="truncate">{item.label}</span>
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
    <div className="shrink-0 border-t border-sidebar-border">
      <div className="m-3 rounded-md border border-sidebar-border bg-card/60 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className={labelCls}>Sync status</span>
          <button
            type="button"
            onClick={() => {
              actions.syncNow();
              toast.success("Simulated sync completed", { description: "No network was contacted." });
            }}
            className="inline-flex items-center gap-1 rounded-sm text-xs text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
          >
            <RefreshCw className="size-3" strokeWidth={1.5} /> Sync
          </button>
        </div>
        <ul className="space-y-1.5">
          {NETWORK_IDS.map((n) => {
            const s = state.sync[n];
            return (
              <li key={n} className="flex items-center justify-between gap-2 text-xs">
                <span className="flex min-w-0 items-center gap-2">
                  <span className={cn("size-1.5 shrink-0 rounded-full", s.stale ? "bg-warning" : "bg-primary")} aria-hidden="true" />
                  <span className="truncate">{NETWORKS[n].name}</span>
                </span>
                <span className={cn("shrink-0 font-mono text-[10px]", s.stale ? "text-warning" : "text-muted-foreground")}>
                  {s.stale ? `Stale ${fmtShort(s.lastSync)}` : `${fmtShort(state.asOf)} 06:00`}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 border-t border-sidebar-border pt-2 font-mono text-[10px] uppercase tracking-[1px] text-muted-foreground">Demo · simulated times</p>
      </div>
    </div>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-[72px] shrink-0 items-center px-5">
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
        <Button variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label={`Theme: ${pref}`}>
          <Icon strokeWidth={1.5} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36 border-border">
        <DropdownMenuRadioGroup value={pref} onValueChange={(v) => setPref(v as ThemePref)}>
          <DropdownMenuRadioItem value="dark" className="text-sm">Dark</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="light" className="text-sm">Light</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system" className="text-sm">System</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DemoControls() {
  const { state, actions } = useDemo();
  return (
    <section aria-label="Demo controls" className="space-y-2.5 border-t border-border pt-3">
      <div className={labelCls}>Demo controls</div>
      <label className="block text-xs text-muted-foreground">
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
          className={cn(inputCls, "mt-1")}
        />
      </label>
      <div>
        <div className="mb-1 text-xs text-muted-foreground">Role</div>
        <Pick label="Prototype role" value={state.role} onChange={(v) => actions.setRole(v as Role)} options={(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: `Role: ${ROLE_LABEL[r]}` }))} />
      </div>
      <Button
        variant="outline"
        size="sm"
        className="w-full border-border bg-transparent"
        onClick={() => {
          actions.reset();
          toast.success("Demo reset", { description: "All data is back to the seeded state." });
        }}
      >
        <RotateCcw strokeWidth={1.5} /> Reset demo
      </Button>
    </section>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const { state } = useDemo();
  const items = exceptions(state);
  const initials = DEMO_USER.split(" ").map((w) => w[0] ?? "").join("").slice(0, 2);

  return (
    <header className="z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-sm lg:px-6 print:hidden">
      <Button variant="ghost" size="icon-sm" className="lg:hidden" onClick={onMenu} aria-label="Open navigation">
        <Menu strokeWidth={1.5} />
      </Button>
      <div className="ml-auto flex items-center gap-3">
        <ThemeMenu />
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="relative text-muted-foreground" aria-label={`Notifications, ${items.length} open`}>
              <Bell strokeWidth={1.5} />
              {items.length ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[9px] font-semibold leading-none text-primary-foreground">{items.length}</span>
              ) : null}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 border-border p-0">
            <div className={cn(labelCls, "border-b border-border px-4 py-2.5")}>Exceptions · {items.length}</div>
            <ul className="max-h-80 overflow-y-auto">
              {items.length === 0 ? <li className="px-4 py-4 text-sm text-muted-foreground">Nothing needs attention.</li> : null}
              {items.map((x) => (
                <li key={x.id} className="border-b border-border px-4 py-2.5 last:border-0">
                  <div className="text-sm font-medium">{x.title}</div>
                  <div className="text-xs text-muted-foreground">{x.detail}</div>
                </li>
              ))}
            </ul>
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Account and demo controls"
              className="flex h-9 items-center gap-2 rounded-md border border-border py-1 pl-1.5 pr-1.5 text-sm hover:bg-muted focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring sm:pr-3"
            >
              <span className="flex size-6 items-center justify-center rounded-full bg-primary font-mono text-[10px] font-semibold text-primary-foreground">{initials}</span>
              <span className="hidden sm:inline">{DEMO_USER}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 space-y-3 border-border p-4 text-sm">
            <div>
              <div className="font-medium">{DEMO_USER}</div>
              <div className="text-xs text-muted-foreground">Fictional user · alex.morgan@wovo.example</div>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <BadgeCheck className="size-3.5 text-primary" strokeWidth={1.5} />
              Viewing as {ROLE_LABEL[state.role]} · as of {fmtDate(state.asOf)}
            </div>
            <DemoControls />
            <p className="text-xs text-muted-foreground">Roles only change labels and which buttons are enabled. This prototype has no real sign-in or authorization.</p>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="app-root h-dvh overflow-hidden bg-background print:h-auto print:overflow-visible">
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
      <div className="flex h-full min-w-0 flex-col lg:pl-60 print:h-auto print:pl-0">
        <TopBar onMenu={() => setOpen(true)} />
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 lg:p-6 print:overflow-visible print:p-0">{children}</main>
      </div>
    </div>
  );
}

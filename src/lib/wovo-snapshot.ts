// WOVO snapshot · Dec 28 2026 · not live.
// Rounded aggregate figures captured once, with the owner's permission, and frozen here.
// They are dated operations statistics, not live data and not official financial results,
// and they are kept apart from the synthetic accounting ledger in src/lib/acct.
// Every individual row further down (publishers, advertisers, managers, tasks) is fictional.

export const SNAPSHOT_LABEL = "WOVO snapshot · Dec 28 2026 · not live";

export interface Trio {
  revenue: string;
  payout: string;
  profit: string;
  change: [string, string, string];
  basis: string;
}

export const SNAPSHOT = Object.freeze({
  affiliates: {
    ranges: {
      "7d": { revenue: "$14.7k", payout: "$11.1k", profit: "$3.6k", change: ["-72.5%", "-69.9%", "-78.4%"], basis: "Last 7 days vs prior 7 days" },
      month: { revenue: "$145.3k", payout: "$103.0k", profit: "$42.3k", change: ["-21.4%", "-18.9%", "-26.9%"], basis: "December month to date vs prior period" },
      lastMonth: { revenue: "$195.2k", payout: "$134.4k", profit: "$60.8k", change: ["-5.8%", "-5.5%", "-6.3%"], basis: "November full month vs prior month" },
    } as Record<string, Trio>,
    activePublishers: "4,601",
    inTesting: "1",
    complianceFlags: "11",
    complianceSubmissions: "906",
  },
  performance: {
    trio: { revenue: "$151.5k", payout: "$107.2k", profit: "$44.2k", change: ["-23.9%", "-21.7%", "-28.8%"], basis: "Last 30 days vs prior 30 days · rounded source values" } as Trio,
    active: "4,601",
    total: "5,518",
    avgCvr: "0.70%",
    avgScore: "2",
  },
  advertiser: {
    tracked: "812",
    pipeline: "$144.9k",
    active: "737",
    inactive: "75",
    live: "58",
    liveMtd: "16",
    stuck: "13",
    weeklyPipeline: "$1.5k",
  },
  team: {
    month: { label: "December month to date", created: "10", live: "1", days: "18.0", conversion: "10%", pipeline: "$0" },
    "7d": { label: "Last 7 days", created: "0", live: "0", days: "0.0", conversion: "0%", pipeline: "$0" },
  } as Record<string, { label: string; created: string; live: string; days: string; conversion: string; pipeline: string }>,
});

/* ---------- Illustrative rows: entirely fictional ---------- */

export const ILLUSTRATIVE_WEEKS = [62, 71, 66, 80, 74, 58, 45, 31]; // relative shape only, no values
// Made-up split of the captured totals between the two traffic sources; the real split was not captured.
export const ILLUSTRATIVE_NETWORK_SHARE = [
  { name: "Callgrid", share: 0.62 },
  { name: "Everflow", share: 0.38 },
];
// The captured 7d chart showed a line from W52 down to zero at W53; W52 is drawn at the captured 7d total.
export const WEEKLY_7D_SHAPE = [
  { w: "W52", v: 14.7 },
  { w: "W53", v: 0 },
];
export const ILLUSTRATIVE_VERTICALS = [
  { name: "Insurance", share: 31 },
  { name: "Home services", share: 24 },
  { name: "Legal", share: 18 },
  { name: "Finance", share: 15 },
  { name: "Health", share: 12 },
];

export const TOP_PUBLISHERS = [
  { name: "Harborline Media", status: "Active", tier: "Platinum", revenue: "$18.4k", cvr: "2.1%", score: 91 },
  { name: "Cedar Peak Leads", status: "Active", tier: "Gold", revenue: "$12.9k", cvr: "1.6%", score: 84 },
  { name: "Bluefin Calls", status: "Active", tier: "Gold", revenue: "$9.7k", cvr: "1.9%", score: 80 },
  { name: "Vantage Row Digital", status: "Active", tier: "Silver", revenue: "$7.2k", cvr: "1.1%", score: 73 },
  { name: "Ironbridge Traffic", status: "Testing", tier: "Silver", revenue: "$4.8k", cvr: "0.8%", score: 61 },
  { name: "Lumen Field Affiliates", status: "Active", tier: "Bronze", revenue: "$3.1k", cvr: "0.6%", score: 55 },
  { name: "Quarry Lane Media", status: "Paused", tier: "Bronze", revenue: "$1.9k", cvr: "0.4%", score: 42 },
];

export const COMPLIANCE_TODO = [
  { id: "CT-01", publisher: "Harborline Media", type: "Inbound", item: "Call script v3 review", status: "Open", submitted: "Dec 27" },
  { id: "CT-02", publisher: "Bluefin Calls", type: "Transfer", item: "Warm transfer disclosure", status: "Pending", submitted: "Dec 26" },
  { id: "CT-03", publisher: "Cedar Peak Leads", type: "Lead Generation", item: "Landing page consent language", status: "In progress", submitted: "Dec 24" },
  { id: "CT-04", publisher: "Vantage Row Digital", type: "Lead Generation", item: "Form field audit", status: "Approved", submitted: "Dec 22" },
  { id: "CT-05", publisher: "Ironbridge Traffic", type: "Inbound", item: "IVR recording sample", status: "Open", submitted: "Dec 22" },
  { id: "CT-06", publisher: "Quarry Lane Media", type: "Transfer", item: "Agent licence proof", status: "Denied", submitted: "Dec 19" },
  { id: "CT-07", publisher: "Lumen Field Affiliates", type: "Lead Generation", item: "Email creative approval", status: "Pending", submitted: "Dec 18" },
  { id: "CT-08", publisher: "Harborline Media", type: "Transfer", item: "Transfer partner list", status: "Approved", submitted: "Dec 16" },
];

export const MANAGER_ATTAINMENT = [
  { name: "Elena Marchetti", publishers: 42, target: "$60k", actual: "$51k", pct: 85 },
  { name: "Marcus Thorne", publishers: 37, target: "$50k", actual: "$46k", pct: 92 },
  { name: "Yuki Tanabe", publishers: 29, target: "$40k", actual: "$27k", pct: 68 },
  { name: "Samira Haddad", publishers: 24, target: "$30k", actual: "$33k", pct: 110 },
];

export const TOP_ADVERTISERS = [
  { name: "Brightwater Insurance", vertical: "Insurance", stage: "Live", pipeline: "$21.0k", owner: "Leo Brandvold" },
  { name: "Stonegate Home Repair", vertical: "Home services", stage: "Technical Setup", pipeline: "$16.5k", owner: "Priscilla Mwangi" },
  { name: "Northfork Legal", vertical: "Legal", stage: "Live", pipeline: "$14.2k", owner: "Leo Brandvold" },
  { name: "Clearpath Lending", vertical: "Finance", stage: "Paperwork", pipeline: "$11.8k", owner: "Dana Whitlock" },
  { name: "Evergreen Health Plans", vertical: "Health", stage: "Creative Submission", pipeline: "$9.4k", owner: "Priscilla Mwangi" },
  { name: "Summitline Roofing", vertical: "Home services", stage: "Buyer Created", pipeline: "$6.0k", owner: "Dana Whitlock" },
];

export const TASKS = [
  { id: "T-01", task: "Chase signed insertion order", advertiser: "Clearpath Lending", owner: "Dana Whitlock", due: "Dec 29", status: "Open" },
  { id: "T-02", task: "Approve call creative", advertiser: "Evergreen Health Plans", owner: "Priscilla Mwangi", due: "Dec 30", status: "In progress" },
  { id: "T-03", task: "Confirm number routing", advertiser: "Stonegate Home Repair", owner: "Priscilla Mwangi", due: "Dec 30", status: "Open" },
  { id: "T-04", task: "Kick-off call", advertiser: "Summitline Roofing", owner: "Dana Whitlock", due: "Jan 4", status: "Open" },
  { id: "T-05", task: "Weekly performance recap", advertiser: "Brightwater Insurance", owner: "Leo Brandvold", due: "Dec 28", status: "Done" },
  { id: "T-06", task: "Budget increase follow-up", advertiser: "Northfork Legal", owner: "Leo Brandvold", due: "Jan 5", status: "In progress" },
];

export const TEAM_MANAGERS = [
  { name: "Leo Brandvold", active: 14, onboarding: 3, avgDays: 12.5, portfolio: 31, emails: 86, targets: { onboarding: 4, avgDays: 14, emails: 80 }, bonus: "Demo tier B" },
  { name: "Priscilla Mwangi", active: 11, onboarding: 4, avgDays: 16.0, portfolio: 27, emails: 64, targets: { onboarding: 4, avgDays: 14, emails: 80 }, bonus: "Demo tier C" },
  { name: "Dana Whitlock", active: 9, onboarding: 2, avgDays: 21.5, portfolio: 22, emails: 91, targets: { onboarding: 4, avgDays: 14, emails: 80 }, bonus: "Demo tier C" },
  { name: "Oskar Lindgren", active: 6, onboarding: 1, avgDays: 13.0, portfolio: 15, emails: 48, targets: { onboarding: 3, avgDays: 14, emails: 60 }, bonus: "Demo tier D" },
];

export const FUNNEL_STAGES = ["Buyer Created", "Paperwork", "Creative Submission", "Technical Setup", "Live"];
export const FUNNEL = [
  { name: "Summitline Roofing", stage: 0, owner: "Dana Whitlock", days: 2 },
  { name: "Pinecrest Solar", stage: 0, owner: "Oskar Lindgren", days: 5 },
  { name: "Clearpath Lending", stage: 1, owner: "Dana Whitlock", days: 9 },
  { name: "Redwood Debt Relief", stage: 1, owner: "Leo Brandvold", days: 14 },
  { name: "Evergreen Health Plans", stage: 2, owner: "Priscilla Mwangi", days: 6 },
  { name: "Stonegate Home Repair", stage: 3, owner: "Priscilla Mwangi", days: 11 },
  { name: "Atlas Auto Cover", stage: 3, owner: "Oskar Lindgren", days: 19 },
  { name: "Brightwater Insurance", stage: 4, owner: "Leo Brandvold", days: 0 },
  { name: "Northfork Legal", stage: 4, owner: "Leo Brandvold", days: 0 },
];

export interface SimpleModule {
  intro: string;
  columns: string[];
  rows: string[][];
  statusColumn: number | null;
}
export const SIMPLE_MODULES: Record<string, SimpleModule> = {
  blacklisted: {
    intro: "Publishers blocked from all campaigns, with the reason and who decided.",
    columns: ["Publisher", "Reason", "Blocked on", "Decided by", "Status"],
    statusColumn: 4,
    rows: [
      ["Greyline Traffic", "Repeated consent violations", "Nov 12, 2026", "Compliance team", "Blocked"],
      ["Rapid Dial Partners", "Recycled call recordings", "Oct 30, 2026", "Compliance team", "Blocked"],
      ["Mirage Lead Co", "Incentivised traffic", "Oct 02, 2026", "Elena Marchetti", "Under appeal"],
      ["Copperfield Affiliates", "Chargeback pattern", "Sep 18, 2026", "Marcus Thorne", "Blocked"],
    ],
  },
  wishlist: {
    intro: "Advertisers the team would like to win, by vertical and next step.",
    columns: ["Advertiser", "Vertical", "Why", "Next step", "Status"],
    statusColumn: 4,
    rows: [
      ["Harbor Mutual", "Insurance", "Strong fit for inbound calls", "Intro through partner", "Researching"],
      ["Keystone Windows", "Home services", "Seasonal demand in Q1", "Send capabilities deck", "Contacted"],
      ["Lighthouse Tax Help", "Finance", "Asked for transfers pricing", "Schedule call", "In conversation"],
      ["Marlow Injury Law", "Legal", "Referred by an existing buyer", "Await reply", "Contacted"],
    ],
  },
  "paperwork-review": {
    intro: "Advertiser documents waiting for review before a buyer can go live.",
    columns: ["Advertiser", "Document", "Submitted", "Reviewer", "Status"],
    statusColumn: 4,
    rows: [
      ["Clearpath Lending", "Insertion order", "Dec 26, 2026", "Dana Whitlock", "In review"],
      ["Redwood Debt Relief", "Tax form", "Dec 23, 2026", "Leo Brandvold", "Missing"],
      ["Summitline Roofing", "Compliance addendum", "Dec 27, 2026", "Dana Whitlock", "In review"],
      ["Evergreen Health Plans", "Insertion order", "Dec 18, 2026", "Priscilla Mwangi", "Approved"],
    ],
  },
  escalations: {
    intro: "Issues raised by buyers or publishers that need a decision.",
    columns: ["Ticket", "Raised by", "Issue", "Owner", "Status"],
    statusColumn: 4,
    rows: [
      ["ESC-041", "Northfork Legal", "Call quality dropped on weekends", "Leo Brandvold", "Open"],
      ["ESC-040", "Bluefin Calls", "Disputed call durations", "Marcus Thorne", "In progress"],
      ["ESC-038", "Brightwater Insurance", "Duplicate leads reported", "Leo Brandvold", "Resolved"],
      ["ESC-036", "Cedar Peak Leads", "Late creative approval", "Elena Marchetti", "Resolved"],
    ],
  },
  "creative-hub": {
    intro: "Creatives submitted for approval, by campaign and format.",
    columns: ["Creative", "Advertiser", "Format", "Submitted", "Status"],
    statusColumn: 4,
    rows: [
      ["Winter savings call script", "Brightwater Insurance", "Call script", "Dec 27, 2026", "In review"],
      ["Roof check landing page", "Summitline Roofing", "Landing page", "Dec 26, 2026", "Changes requested"],
      ["Free case review email", "Northfork Legal", "Email", "Dec 22, 2026", "Approved"],
      ["Plan finder banner set", "Evergreen Health Plans", "Display", "Dec 20, 2026", "Approved"],
    ],
  },
  settings: {
    intro: "Workspace settings as they appear in Wovo. Read-only here.",
    columns: ["Setting", "Value", "Area", "Changed", "Status"],
    statusColumn: 4,
    rows: [
      ["Workspace name", "Wovo (demo)", "General", "Jan 2026", "Read-only"],
      ["Default timezone", "America/New_York", "General", "Jan 2026", "Read-only"],
      ["Network connections", "Everflow, CallGrid, LeadProsper (simulated)", "Integrations", "Dec 2026", "Read-only"],
      ["Notification digest", "Daily at 08:00", "Notifications", "Nov 2026", "Read-only"],
    ],
  },
};

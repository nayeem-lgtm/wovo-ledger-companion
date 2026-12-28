// Fictional demo data only. No real partners, people, bank details or network accounts.
import { addDays, parts, round2 } from "./dates";
import type {
  Buyer,
  Campaign,
  Cycle,
  NetworkId,
  Publisher,
  Settings,
  SourceEvent,
  Staff,
  Terms,
} from "./types";

export const DATA_START = "2026-12-01";
export const DATA_END = "2027-03-31";
export const DEFAULT_AS_OF = "2027-01-05";
export const DEMO_USER = "Alex Morgan";

export const NETWORKS: Record<NetworkId, { name: string; prefix: string }> = {
  everflow: { name: "Everflow", prefix: "EF" },
  callgrid: { name: "CallGrid", prefix: "CG" },
  leadprosper: { name: "LeadProsper", prefix: "LP" },
};
export const NETWORK_IDS: NetworkId[] = ["everflow", "callgrid", "leadprosper"];

export const CYCLE_LABEL: Record<Cycle, string> = {
  weekly: "Weekly",
  biweekly: "Bi-weekly",
  semimonthly: "Twice monthly",
  monthly: "Monthly",
};
export const CYCLE_RULE: Record<Cycle, string> = {
  weekly: "Monday – Sunday",
  biweekly: "14-day periods from the bi-weekly anchor",
  semimonthly: "1st – 15th and 16th – month end",
  monthly: "First – last day of the month",
};

export const STAFF: Staff[] = [
  { id: "s1", name: "Maya Okafor", title: "Senior Affiliate Manager", initials: "MO", team: "affiliate" },
  { id: "s2", name: "Daniel Reyes", title: "Affiliate Manager", initials: "DR", team: "affiliate" },
  { id: "s3", name: "Priya Nair", title: "Affiliate Manager", initials: "PN", team: "affiliate" },
  { id: "s4", name: "Tom Whitfield", title: "Account Manager", initials: "TW", team: "buyer" },
  { id: "s5", name: "Sara Lindqvist", title: "Account Manager", initials: "SL", team: "buyer" },
  { id: "s6", name: "Jamal Carter", title: "Senior Account Manager", initials: "JC", team: "buyer" },
];
export function staffName(id: string): string {
  return STAFF.find((s) => s.id === id)?.name ?? "Unassigned";
}

export const ACCOUNTS = [
  { code: "1000", name: "Bank – Operating" },
  { code: "1100", name: "Accounts Receivable" },
  { code: "2000", name: "Accounts Payable" },
  { code: "2100", name: "Tax Payable" },
  { code: "4000", name: "Revenue – Network" },
  { code: "5000", name: "Publisher Costs" },
  { code: "6100", name: "Bank Fees" },
  { code: "6900", name: "Other Adjustments" },
];
export function accountName(code: string): string {
  const a = ACCOUNTS.find((x) => x.code === code);
  return a ? `${a.code} · ${a.name}` : code;
}

export const BUYER_STAGES = ["Lead", "Qualified", "Paperwork", "Onboarding", "Live", "Scaling"];

export const CAMPAIGNS: Campaign[] = [
  { id: "c1", name: "Solar – Inbound Calls", buyerId: "b1", network: "callgrid", trafficType: "Calls" },
  { id: "c2", name: "Solar – Web Leads", buyerId: "b1", network: "everflow", trafficType: "Web leads" },
  { id: "c3", name: "Auto Insurance – Clicks", buyerId: "b2", network: "everflow", trafficType: "Clicks" },
  { id: "c4", name: "Auto Insurance – Live Transfers", buyerId: "b2", network: "callgrid", trafficType: "Calls" },
  { id: "c5", name: "Medicare – Web Leads", buyerId: "b3", network: "leadprosper", trafficType: "Web leads" },
  { id: "c6", name: "Personal Loans – Leads", buyerId: "b4", network: "leadprosper", trafficType: "Web leads" },
  { id: "c7", name: "Home Warranty – Calls", buyerId: "b5", network: "callgrid", trafficType: "Calls" },
  { id: "c8", name: "EU Energy – Leads", buyerId: "b6", network: "everflow", trafficType: "Web leads" },
  { id: "c9", name: "Mass Tort – Calls", buyerId: "b7", network: "callgrid", trafficType: "Calls" },
  { id: "c10", name: "Mass Tort – Leads", buyerId: "b7", network: "leadprosper", trafficType: "Web leads" },
];
export function campaignById(id: string): Campaign | undefined {
  return CAMPAIGNS.find((c) => c.id === id);
}

const FLOWS: { pub: string; camp: string; base: number; rate: number; alt: NetworkId | null }[] = [
  { pub: "p1", camp: "c1", base: 2400, rate: 0.68, alt: null },
  { pub: "p1", camp: "c2", base: 1500, rate: 0.66, alt: "callgrid" },
  { pub: "p1", camp: "c8", base: 900, rate: 0.7, alt: null },
  { pub: "p2", camp: "c3", base: 1100, rate: 0.72, alt: null },
  { pub: "p2", camp: "c2", base: 400, rate: 0.7, alt: null },
  { pub: "p3", camp: "c5", base: 1300, rate: 0.69, alt: "everflow" },
  { pub: "p3", camp: "c6", base: 700, rate: 0.64, alt: null },
  { pub: "p4", camp: "c4", base: 950, rate: 0.71, alt: null },
  { pub: "p4", camp: "c9", base: 800, rate: 0.62, alt: null },
  { pub: "p5", camp: "c7", base: 600, rate: 0.67, alt: null },
  { pub: "p5", camp: "c3", base: 300, rate: 0.7, alt: null },
  { pub: "p6", camp: "c9", base: 500, rate: 0.65, alt: null },
  { pub: "p6", camp: "c1", base: 350, rate: 0.66, alt: null },
  { pub: "p7", camp: "c10", base: 650, rate: 0.68, alt: null },
  { pub: "p7", camp: "c5", base: 300, rate: 0.7, alt: null },
  { pub: "p8", camp: "c7", base: 90, rate: 0.66, alt: null },
  { pub: "p8", camp: "c6", base: 60, rate: 0.66, alt: null },
];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let cache: SourceEvent[] | null = null;
/** Deterministic simulated network imports (one aggregated event per day, publisher and campaign). */
export function baseEvents(): SourceEvent[] {
  if (cache) return cache;
  const rnd = mulberry32(20261201);
  const out: SourceEvent[] = [];
  for (let d = DATA_START; d <= DATA_END; d = addDays(d, 1)) {
    const dow = parts(d).dow;
    const wk = dow === 0 || dow === 6 ? 0.6 : 1;
    for (const f of FLOWS) {
      const camp = campaignById(f.camp);
      if (!camp) continue;
      const revenue = round2(f.base * wk * (0.75 + rnd() * 0.5));
      const payout = round2(revenue * f.rate);
      const r = rnd();
      const status: SourceEvent["status"] =
        r < 0.03 ? "held" : r < 0.05 ? "disputed" : r < 0.065 ? "reversed" : "approved";
      const id = `${NETWORKS[camp.network].prefix}-${d.split("-").join("")}-${f.pub}-${f.camp}`;
      const ev: SourceEvent = {
        id,
        date: d,
        network: camp.network,
        campaignId: camp.id,
        publisherId: f.pub,
        revenue,
        payout,
        status,
        late: false,
      };
      out.push(ev);
      // The same event occasionally arrives through a second linked network: same event ID.
      if (f.alt && rnd() < 0.08) out.push({ ...ev, network: f.alt });
    }
  }
  cache = out;
  return out;
}

const t = (cycle: Cycle, netDays: number, anchor: Terms["anchor"] = "issue_date", currency = "USD"): Terms => ({
  cycle,
  netDays,
  anchor,
  currency,
  effectiveDate: "2026-01-01",
});
const seedAudit = (text: string) => [{ at: "2026-01-01 09:00", by: "System import", text }];

export function seedPublishers(): Publisher[] {
  const base = {
    kind: "publisher" as const,
    entityId: "us",
    termsHistory: [],
    taxCode: "NONE",
    exceptionNotes: "",
    complianceHold: false,
  };
  return [
    {
      ...base, id: "p1", name: "Northbeam Media", legalName: "Northbeam Media Group LLC", status: "Active", tier: "Platinum",
      managerId: "s1", networks: [{ network: "everflow", externalId: "EF-AFF-2041", mapped: true }, { network: "callgrid", externalId: "CG-SRC-118", mapped: true }],
      terms: t("monthly", 30), termsAudit: seedAudit("Terms set: Monthly · Net 30 · issue-date anchor"), paymentMethod: "ACH •••• 4821", minPayout: 500,
      convRate: 12.4, score: 94, revenueTotal: 1_842_300, basis: "Revenue share with per-call floors on solar inbound. Exclusive on EU Energy leads.",
      promo: "Paid search, native, connected TV call extensions.", contact: { name: "Hannah Brooks", email: "finance@northbeam.example", phone: "+1 (555) 010-2041" },
      address: "410 Demo Avenue, Suite 900, Austin, TX 78701", notes: [{ at: "2026-12-18 14:10", by: "Maya Okafor", text: "Q1 volume plan agreed: +15% on solar inbound." }],
    },
    {
      ...base, id: "p2", name: "ClickHarbor", legalName: "ClickHarbor Inc.", status: "Active", tier: "Gold",
      managerId: "s2", networks: [{ network: "everflow", externalId: "EF-AFF-3310", mapped: true }],
      terms: t("weekly", 7), termsAudit: seedAudit("Terms set: Weekly · Net 7 · issue-date anchor"), paymentMethod: "ACH •••• 0937", minPayout: 250,
      convRate: 8.1, score: 86, revenueTotal: 612_900, basis: "CPC with weekly quality review.", promo: "Comparison sites, email newsletters.",
      contact: { name: "Owen Patel", email: "ap@clickharbor.example", phone: "+1 (555) 010-3310" }, address: "77 Sample Street, Denver, CO 80202",
      notes: [{ at: "2026-12-22 10:02", by: "Daniel Reyes", text: "Asked for weekly remittance summary by email." }],
    },
    {
      ...base, id: "p3", name: "LeadSpring Digital", legalName: "LeadSpring Digital Ltd.", status: "Active", tier: "Gold",
      managerId: "s1", networks: [{ network: "leadprosper", externalId: "LP-SUP-552", mapped: true }, { network: "everflow", externalId: "EF-AFF-1187", mapped: true }],
      terms: t("semimonthly", 15), termsAudit: seedAudit("Terms set: Twice monthly · Net 15 · issue-date anchor"), paymentMethod: "Wire •••• 7754", minPayout: 500,
      convRate: 10.9, score: 89, revenueTotal: 934_100, basis: "CPL, tiered by contact rate.", promo: "Social lead forms, SMS re-engagement.",
      contact: { name: "Grace Kim", email: "billing@leadspring.example", phone: "+1 (555) 010-0552" }, address: "12 Placeholder Road, Miami, FL 33130", notes: [],
    },
    {
      ...base, id: "p4", name: "Apex Call Partners", legalName: "Apex Call Partners LLC", status: "Active", tier: "Silver",
      managerId: "s3", networks: [{ network: "callgrid", externalId: "CG-SRC-204", mapped: true }],
      terms: t("biweekly", 14), termsAudit: seedAudit("Terms set: Bi-weekly · Net 14 · issue-date anchor"), paymentMethod: "ACH •••• 6602", minPayout: 250,
      convRate: 15.2, score: 78, revenueTotal: 488_700, basis: "Per qualified call (90s+).", promo: "Call centers, warm transfers.",
      contact: { name: "Luis Ortega", email: "accounts@apexcalls.example", phone: "+1 (555) 010-0204" }, address: "9 Fictional Plaza, Phoenix, AZ 85004", notes: [],
    },
    {
      ...base, id: "p5", name: "BrightPath Affiliates", legalName: "BrightPath Affiliates LLC", status: "Pending", tier: "Silver",
      managerId: "s2", networks: [{ network: "everflow", externalId: "EF-AFF-4420", mapped: true }, { network: "callgrid", externalId: "CG-SRC-377", mapped: true }],
      terms: null, termsAudit: [], paymentMethod: "Not provided", minPayout: 250,
      convRate: 6.7, score: 71, revenueTotal: 96_400, basis: "Onboarding – trial budget.", promo: "Display and push.",
      contact: { name: "Nora Singh", email: "hello@brightpath.example", phone: "+1 (555) 010-4420" }, address: "301 Example Blvd, Portland, OR 97204",
      notes: [{ at: "2026-12-29 16:40", by: "Daniel Reyes", text: "Waiting on signed IO before payment terms can be configured." }],
    },
    {
      ...base, id: "p6", name: "Summit Traffic Co", legalName: "Summit Traffic Company LLC", status: "Paused", tier: "Bronze",
      managerId: "s3", networks: [{ network: "callgrid", externalId: "CG-SRC-415", mapped: true }],
      terms: t("monthly", 45), termsAudit: [...seedAudit("Terms set: Monthly · Net 45 · issue-date anchor"), { at: "2026-12-11 11:20", by: "Alex Morgan", text: "Compliance hold enabled: call-quality audit in progress." }],
      paymentMethod: "ACH •••• 1190", minPayout: 500, complianceHold: true, exceptionNotes: "Call-quality audit in progress. Payouts held until compliance sign-off.",
      convRate: 5.3, score: 52, revenueTotal: 210_800, basis: "Per qualified call.", promo: "Outbound call center.",
      contact: { name: "Derek Hale", email: "ops@summittraffic.example", phone: "+1 (555) 010-0415" }, address: "58 Mock Lane, Salt Lake City, UT 84101", notes: [],
    },
    {
      ...base, id: "p7", name: "Maple Reach", legalName: "Maple Reach Marketing Inc.", status: "Active", tier: "Silver",
      managerId: "s1", networks: [{ network: "leadprosper", externalId: "LP-SUP-801", mapped: true }],
      terms: t("weekly", 7, "period_end", "CAD"), termsAudit: seedAudit("Terms set: Weekly · Net 7 · period-end anchor · CAD"), paymentMethod: "EFT •••• 3345", minPayout: 300,
      convRate: 9.4, score: 81, revenueTotal: 301_500, basis: "CPL, paid in CAD at the settings exchange rate.", promo: "Content and SEO.",
      contact: { name: "Claire Tremblay", email: "finance@maplereach.example", phone: "+1 (555) 010-0801" }, address: "220 Demo Street West, Toronto, ON M5H 0A0", notes: [],
    },
    {
      ...base, id: "p8", name: "Orchid Leads", legalName: "Orchid Leads LLC", status: "Active", tier: "Bronze",
      managerId: "s3", networks: [{ network: "callgrid", externalId: "Unmapped sub-ID 9917", mapped: false }, { network: "leadprosper", externalId: "LP-SUP-930", mapped: true }],
      terms: t("monthly", 30), termsAudit: seedAudit("Terms set: Monthly · Net 30 · issue-date anchor"), paymentMethod: "ACH •••• 2208", minPayout: 1000,
      convRate: 4.8, score: 63, revenueTotal: 28_300, basis: "Test partner, low volume.", promo: "Niche blogs.",
      contact: { name: "Ivy Chen", email: "ivy@orchidleads.example", phone: "+1 (555) 010-0930" }, address: "5 Sample Court, Raleigh, NC 27601", notes: [],
    },
  ];
}

export function seedBuyers(): Buyer[] {
  const base = { kind: "buyer" as const, entityId: "us", termsHistory: [], taxCode: "NONE", prepaidBalance: 0 };
  const paperwork = [
    { name: "Insertion order", status: "Signed" },
    { name: "W-9 / tax form", status: "On file" },
    { name: "Compliance addendum", status: "Signed" },
  ];
  return [
    {
      ...base, id: "b1", name: "Solara Home Energy", legalName: "Solara Home Energy Inc.", stage: 5, ownerId: "s6", vertical: "Solar", billingType: "postpaid",
      networks: [{ network: "callgrid", externalId: "CG-BUY-031", mapped: true }, { network: "everflow", externalId: "EF-ADV-112", mapped: true }],
      terms: t("monthly", 30), termsAudit: seedAudit("Terms set: Monthly · Net 30 · issue-date anchor"), deliveryMethod: "Email PDF (simulated)", creditLimit: 250_000, paperwork,
      contact: { name: "Rachel Stone", email: "ap@solara.example", phone: "+1 (555) 020-0112" }, address: "1500 Illustrative Way, San Diego, CA 92101",
      notes: [{ at: "2026-12-30 09:15", by: "Jamal Carter", text: "AP confirmed remaining November balance will be paid mid-January." }],
    },
    {
      ...base, id: "b2", name: "Guardian Auto Insurance", legalName: "Guardian Auto Insurance Co.", stage: 4, ownerId: "s4", vertical: "Insurance", billingType: "postpaid",
      networks: [{ network: "everflow", externalId: "EF-ADV-207", mapped: true }, { network: "callgrid", externalId: "CG-BUY-044", mapped: true }],
      terms: t("weekly", 7), termsAudit: seedAudit("Terms set: Weekly · Net 7 · issue-date anchor"), deliveryMethod: "Buyer portal (simulated)", creditLimit: 60_000, paperwork,
      contact: { name: "Marcus Lee", email: "payables@guardianauto.example", phone: "+1 (555) 020-0207" }, address: "88 Placeholder Parkway, Columbus, OH 43215", notes: [],
    },
    {
      ...base, id: "b3", name: "MedicareFirst Advisors", legalName: "MedicareFirst Advisors LLC", stage: 4, ownerId: "s5", vertical: "Health", billingType: "postpaid",
      networks: [{ network: "leadprosper", externalId: "LP-BUY-310", mapped: true }],
      terms: t("semimonthly", 15), termsAudit: seedAudit("Terms set: Twice monthly · Net 15 · issue-date anchor"), deliveryMethod: "Email PDF (simulated)", creditLimit: 80_000, paperwork,
      contact: { name: "Elaine Foster", email: "billing@medicarefirst.example", phone: "+1 (555) 020-0310" }, address: "640 Demo Drive, Tampa, FL 33602", notes: [],
    },
    {
      ...base, id: "b4", name: "QuickLoan Direct", legalName: "QuickLoan Direct LLC", stage: 4, ownerId: "s4", vertical: "Finance", billingType: "prepaid", prepaidBalance: 18_500,
      networks: [{ network: "leadprosper", externalId: "LP-BUY-402", mapped: true }],
      terms: t("monthly", 0), termsAudit: seedAudit("Prepaid: usage draws down the deposit, no invoice is generated"), deliveryMethod: "Statement only (simulated)", creditLimit: 0, paperwork,
      contact: { name: "Vince Romano", email: "finance@quickloan.example", phone: "+1 (555) 020-0402" }, address: "31 Example Square, Chicago, IL 60601", notes: [],
    },
    {
      ...base, id: "b5", name: "HomeShield Warranty", legalName: "HomeShield Warranty Corp.", stage: 3, ownerId: "s5", vertical: "Home services", billingType: "postpaid",
      networks: [{ network: "callgrid", externalId: "CG-BUY-058", mapped: true }],
      terms: null, termsAudit: [], deliveryMethod: "Not configured", creditLimit: 25_000,
      paperwork: [{ name: "Insertion order", status: "In review" }, { name: "W-9 / tax form", status: "Missing" }, { name: "Compliance addendum", status: "Signed" }],
      contact: { name: "Tanya Webb", email: "accounts@homeshield.example", phone: "+1 (555) 020-0058" }, address: "17 Fictional Row, Nashville, TN 37203",
      notes: [{ at: "2027-01-04 13:30", by: "Sara Lindqvist", text: "Traffic is live on a trial. Payment terms still to be agreed." }],
    },
    {
      ...base, id: "b6", name: "Nordlicht Media", legalName: "Nordlicht Media GmbH", stage: 5, ownerId: "s6", vertical: "Energy (EU)", billingType: "postpaid", entityId: "eu", taxCode: "VAT21",
      networks: [{ network: "everflow", externalId: "EF-ADV-390", mapped: true }],
      terms: t("monthly", 30, "period_end", "EUR"), termsAudit: seedAudit("Terms set: Monthly · Net 30 · period-end anchor · EUR"), deliveryMethod: "E-invoice (simulated)", creditLimit: 90_000, paperwork,
      contact: { name: "Jonas Becker", email: "buchhaltung@nordlicht.example", phone: "+49 30 5550 0390" }, address: "Beispielstraße 14, 10115 Berlin, Germany", notes: [],
    },
    {
      ...base, id: "b7", name: "Titan Legal Group", legalName: "Titan Legal Group PLLC", stage: 4, ownerId: "s4", vertical: "Legal", billingType: "postpaid",
      networks: [{ network: "callgrid", externalId: "CG-BUY-071", mapped: true }, { network: "leadprosper", externalId: "LP-BUY-515", mapped: true }],
      terms: t("biweekly", 14), termsAudit: seedAudit("Terms set: Bi-weekly · Net 14 · issue-date anchor"), deliveryMethod: "Email PDF (simulated)", creditLimit: 45_000, paperwork,
      contact: { name: "Paula Grant", email: "ap@titanlegal.example", phone: "+1 (555) 020-0515" }, address: "2 Mock Tower, Floor 30, Houston, TX 77002",
      notes: [{ at: "2026-12-19 15:45", by: "Tom Whitfield", text: "Second reminder sent for the October balance. Promised partial payment." }],
    },
  ];
}

export function seedSettings(): Settings {
  return {
    timezone: "America/New_York",
    cutoffHour: 0,
    biweeklyAnchor: "2026-11-30",
    templates: [
      { id: "t1", name: "Weekly · Net 7", cycle: "weekly", netDays: 7, anchor: "issue_date" },
      { id: "t2", name: "Bi-weekly · Net 14", cycle: "biweekly", netDays: 14, anchor: "issue_date" },
      { id: "t3", name: "Twice monthly · Net 15", cycle: "semimonthly", netDays: 15, anchor: "issue_date" },
      { id: "t4", name: "Monthly · Net 30", cycle: "monthly", netDays: 30, anchor: "issue_date" },
      { id: "t5", name: "Monthly · Net 30 (period end)", cycle: "monthly", netDays: 30, anchor: "period_end" },
      { id: "t6", name: "Monthly · Net 45", cycle: "monthly", netDays: 45, anchor: "issue_date" },
    ],
    lists: {
      taxCodes: [
        { code: "NONE", name: "No tax", rate: "0" },
        { code: "VAT21", name: "EU VAT (demo)", rate: "21" },
        { code: "ST8", name: "Sales tax (demo)", rate: "8" },
      ],
      currencies: [
        { code: "USD", name: "US Dollar (base)", rate: "1" },
        { code: "EUR", name: "Euro", rate: "0.92" },
        { code: "CAD", name: "Canadian Dollar", rate: "1.36" },
        { code: "GBP", name: "Pound Sterling", rate: "0.79" },
      ],
      company: [
        { field: "Company name", value: "Wovo Media (demo)" },
        { field: "Fiscal year start", value: "January" },
        { field: "Base currency", value: "USD" },
        { field: "Finance contact", value: "finance@wovo.example" },
      ],
      entities: [
        { id: "us", name: "Wovo Media LLC", country: "United States", currency: "USD" },
        { id: "eu", name: "Wovo Europe B.V.", country: "Netherlands", currency: "EUR" },
      ],
      sequences: [
        { document: "Invoice", prefix: "INV-", padding: "4" },
        { document: "Bill / payout", prefix: "BILL-", padding: "4" },
        { document: "Credit / debit memo", prefix: "CM-", padding: "4" },
        { document: "Journal entry", prefix: "JE-", padding: "4" },
      ],
      mappings: [
        { event: "Invoice issued", debit: "1100 Accounts Receivable", credit: "4000 Revenue – Network" },
        { event: "Bill approved", debit: "5000 Publisher Costs", credit: "2000 Accounts Payable" },
        { event: "Buyer payment (simulated)", debit: "1000 Bank – Operating", credit: "1100 Accounts Receivable" },
        { event: "Publisher payment (simulated)", debit: "2000 Accounts Payable", credit: "1000 Bank – Operating" },
        { event: "Buyer credit memo", debit: "4000 Revenue – Network", credit: "1100 Accounts Receivable" },
        { event: "Publisher credit memo", debit: "2000 Accounts Payable", credit: "5000 Publisher Costs" },
      ],
      categories: [
        { name: "Network revenue", type: "Income" },
        { name: "Publisher payouts", type: "Cost of revenue" },
        { name: "Fraud reversals", type: "Adjustment" },
        { name: "Bank fees", type: "Expense" },
      ],
      campaigns: CAMPAIGNS.map((c) => ({ name: c.name, network: NETWORKS[c.network].name, traffic: c.trafficType })),
      costCenters: [
        { code: "CC-100", name: "Affiliate operations" },
        { code: "CC-200", name: "Advertiser sales" },
        { code: "CC-300", name: "Finance" },
      ],
      bankAccounts: [
        { name: "Operating account", bank: "Demo National Bank", number: "•••• 1042", currency: "USD" },
        { name: "EUR collections", bank: "Sample Bank Europe", number: "•••• 7781", currency: "EUR" },
      ],
      paymentMethods: [
        { name: "ACH", note: "Simulated – no transfer is made" },
        { name: "Wire", note: "Simulated – no transfer is made" },
        { name: "EFT", note: "Simulated – no transfer is made" },
        { name: "Card", note: "Simulated – no transfer is made" },
      ],
    },
  };
}

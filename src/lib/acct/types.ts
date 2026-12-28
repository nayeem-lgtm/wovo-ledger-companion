export type Side = "AR" | "AP";
export type NetworkId = "everflow" | "callgrid" | "leadprosper";
export type Cycle = "weekly" | "biweekly" | "semimonthly" | "monthly";
export type Anchor = "issue_date" | "period_end";
export type Role = "admin" | "finance" | "manager";

export interface Terms {
  cycle: Cycle;
  netDays: number;
  effectiveDate: string;
  anchor: Anchor;
  currency: string;
}
export interface AuditEntry {
  at: string;
  by: string;
  text: string;
}
export interface Staff {
  id: string;
  name: string;
  title: string;
  initials: string;
  team: "affiliate" | "buyer";
}
export interface LinkedNetwork {
  network: NetworkId;
  externalId: string;
  mapped: boolean;
}
interface PartnerBase {
  id: string;
  name: string;
  legalName: string;
  entityId: string;
  networks: LinkedNetwork[];
  terms: Terms | null;
  termsHistory: Terms[];
  termsAudit: AuditEntry[];
  notes: AuditEntry[];
  taxCode: string;
  contact: { name: string; email: string; phone: string };
  address: string;
}
export interface Publisher extends PartnerBase {
  kind: "publisher";
  status: "Active" | "Paused" | "Pending";
  tier: "Platinum" | "Gold" | "Silver" | "Bronze";
  managerId: string;
  paymentMethod: string;
  minPayout: number;
  complianceHold: boolean;
  exceptionNotes: string;
  convRate: number;
  score: number;
  revenueTotal: number;
  basis: string;
  promo: string;
}
export interface Buyer extends PartnerBase {
  kind: "buyer";
  stage: number;
  ownerId: string;
  vertical: string;
  billingType: "prepaid" | "postpaid";
  deliveryMethod: string;
  creditLimit: number;
  prepaidBalance: number;
  paperwork: { name: string; status: string }[];
}
export type Partner = Publisher | Buyer;

export interface Campaign {
  id: string;
  name: string;
  buyerId: string;
  network: NetworkId;
  trafficType: string;
}
export interface SourceEvent {
  id: string;
  date: string;
  network: NetworkId;
  campaignId: string;
  publisherId: string;
  revenue: number;
  payout: number;
  status: "approved" | "held" | "disputed" | "reversed";
  late: boolean;
}

export interface DocLine {
  description: string;
  network: NetworkId | null;
  campaign: string | null;
  trafficType: string | null;
  qty: number;
  rate: number;
  amount: number;
}
export interface Payment {
  id: string;
  date: string;
  amount: number;
  method: string;
  reference: string;
}
export type DocStatus = "draft" | "pending_review" | "issued" | "void";
export interface Doc {
  id: string;
  side: Side;
  number: string;
  partnerId: string;
  entityId: string;
  currency: string;
  periodStart: string | null;
  periodEnd: string | null;
  idemKey: string | null;
  issueDate: string;
  dueDate: string;
  termsLabel: string;
  lines: DocLine[];
  sourceAmount: number;
  adjustments: number;
  discount: number;
  taxRate: number;
  tax: number;
  total: number;
  heldAmount: number;
  eventCount: number;
  duplicatesRemoved: number;
  status: DocStatus;
  payments: Payment[];
  audit: AuditEntry[];
  snapshotNet: number;
  snapshotAt: string;
  manual: boolean;
  notes: string;
  voidReason: string | null;
  campaign: string | null;
  ledgerAccount: string;
  paymentMethod: string;
}
export interface Memo {
  id: string;
  number: string;
  side: Side;
  kind: "credit" | "debit";
  docId: string;
  partnerId: string;
  currency: string;
  amount: number;
  reason: string;
  date: string;
  by: string;
}
export interface BankTxn {
  id: string;
  date: string;
  description: string;
  amount: number;
  currency: string;
  accountId: string;
  match: { docId: string; paymentId: string } | null;
  category: string | null;
}
export interface JournalLine {
  account: string;
  debit: number;
  credit: number;
}
export interface JournalEntry {
  id: string;
  date: string;
  ref: string;
  memo: string;
  docId: string | null;
  currency: string;
  source: "invoice" | "bill" | "payment" | "memo" | "manual";
  lines: JournalLine[];
}
export interface TermTemplate {
  id: string;
  name: string;
  cycle: Cycle;
  netDays: number;
  anchor: Anchor;
}
export type ListRow = Record<string, string>;
export interface Settings {
  timezone: string;
  cutoffHour: number;
  biweeklyAnchor: string;
  templates: TermTemplate[];
  lists: Record<string, ListRow[]>;
}
export interface SyncState {
  stale: boolean;
  lastSync: string;
}
export interface DemoState {
  version: number;
  asOf: string;
  role: Role;
  publishers: Publisher[];
  buyers: Buyer[];
  docs: Doc[];
  memos: Memo[];
  bank: BankTxn[];
  manualJournal: JournalEntry[];
  lateEvents: SourceEvent[];
  sync: Record<NetworkId, SyncState>;
  seq: { inv: number; bill: number; memo: number; je: number; id: number };
  settings: Settings;
  activity: AuditEntry[];
}

export interface PreviewRow {
  key: string;
  side: Side;
  partnerId: string;
  partnerName: string;
  entityId: string;
  currency: string;
  start: string | null;
  end: string | null;
  close: string | null;
  issue: string | null;
  due: string | null;
  termsLabel: string;
  terms: Terms | null;
  gross: number;
  adjustments: number;
  held: number;
  net: number;
  taxRate: number;
  tax: number;
  total: number;
  eventCount: number;
  duplicates: number;
  lines: DocLine[];
  status: "ready" | "open" | "generated" | "skipped";
  reason: string | null;
  reasonCode: string | null;
  docId: string | null;
  clipped: boolean;
}

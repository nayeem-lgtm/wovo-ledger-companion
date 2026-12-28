// Calendar-date helpers. Dates are ISO strings (YYYY-MM-DD) handled in UTC so that
// arithmetic is exact across month ends, year rollover and leap days.
const DAY = 86_400_000;

export function toTime(d: string): number {
  const [y, m, dd] = d.split("-").map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, dd ?? 1);
}
export function fromTime(t: number): string {
  return new Date(t).toISOString().slice(0, 10);
}
export function addDays(d: string, n: number): string {
  return fromTime(toTime(d) + n * DAY);
}
export function diffDays(a: string, b: string): number {
  return Math.round((toTime(a) - toTime(b)) / DAY);
}
export function parts(d: string) {
  const dt = new Date(toTime(d));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate(), dow: dt.getUTCDay() };
}
export function ymd(y: number, m: number, d: number): string {
  return fromTime(Date.UTC(y, m, d));
}
export function startOfMonth(d: string): string {
  const p = parts(d);
  return ymd(p.y, p.m, 1);
}
export function endOfMonth(d: string): string {
  const p = parts(d);
  return ymd(p.y, p.m + 1, 0);
}
export function isValidDate(d: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const t = toTime(d);
  return !Number.isNaN(t) && fromTime(t) === d;
}
export const maxDate = (a: string, b: string) => (a > b ? a : b);
export const minDate = (a: string, b: string) => (a < b ? a : b);

const long = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const short = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function fmtDate(d: string | null | undefined): string {
  if (!d) return "—";
  return long.format(new Date(toTime(d)));
}
export function fmtShort(d: string | null | undefined): string {
  if (!d) return "—";
  return short.format(new Date(toTime(d)));
}
export function fmtRange(s: string | null, e: string | null): string {
  if (!s || !e) return "—";
  return parts(s).y === parts(e).y ? `${fmtShort(s)} – ${fmtDate(e)}` : `${fmtDate(s)} – ${fmtDate(e)}`;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
const moneyFmt = new Map<string, Intl.NumberFormat>();
export function fmtMoney(n: number, cur = "USD", compact = false): string {
  const key = `${cur}${compact ? "c" : ""}`;
  let f = moneyFmt.get(key);
  if (!f) {
    f = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: cur,
      ...(compact
        ? { notation: "compact" as const, maximumFractionDigits: 1 }
        : { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    });
    moneyFmt.set(key, f);
  }
  return f.format(n);
}

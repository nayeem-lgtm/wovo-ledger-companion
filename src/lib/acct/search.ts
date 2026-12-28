export interface PageSearch {
  tab?: string | undefined;
  q?: string | undefined;
  status?: string | undefined;
  doc?: string | undefined;
  bucket?: string | undefined;
  view?: string | undefined;
  month?: string | undefined;
}
const KEYS = ["tab", "q", "status", "doc", "bucket", "view", "month"] as const;
export function parseSearch(s: Record<string, unknown>): PageSearch {
  const out: PageSearch = {};
  for (const k of KEYS) {
    const v = s[k];
    if (typeof v === "string" && v.length > 0 && v.length < 80) out[k] = v;
  }
  return out;
}

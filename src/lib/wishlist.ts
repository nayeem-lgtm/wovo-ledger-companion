// Editable wishlist sheets (Affiliate and Advertiser). Pure functions; fictional rows only.
export type WishKind = "affiliate" | "advertiser";
export interface WishRow {
  id: string;
  heading: boolean;
  cells: string[];
}
export interface WishSheet {
  id: string;
  name: string;
  columns: string[];
  rows: WishRow[];
}
export interface WishBook {
  nextId: number;
  sheets: WishSheet[];
}

export const WISH_COLUMNS = ["Offer Name", "URL (If Applicable)", "Expected Payout for publisher"];
export const MAX_COLUMNS = 26;

type SeedRow = string | [string, string, string];
const SEED: Record<WishKind, { name: string; rows: SeedRow[] }[]> = {
  affiliate: [
    {
      name: "Maya",
      rows: [
        "Insurance",
        ["RoadSure Coverage", "", "Revshare"],
        ["Finch Quote Finder", "https://finchquotes.example", "Revshare"],
        ["PolicyLantern", "", "Revshare"],
        ["Affordable Auto Compare", "", ""],
        "Home Services",
        ["BrightRoof Estimates", "https://brightroof.example", "$45 per call"],
        ["TubToShower Pros", "", "$38 per call"],
      ],
    },
    {
      name: "Daniel",
      rows: [
        "Finance / Loans / Debt",
        ["ClearSlate Debt Help", "https://clearslate.example", "$32 per lead"],
        ["Harborline Personal Loans", "", "Revshare"],
        "Legal",
        ["Northgate Injury Intake", "", "$120 per call"],
      ],
    },
    {
      name: "Priya",
      rows: [
        "Health",
        ["Evercare Plan Match", "https://evercare.example", "$28 per call"],
        ["SilverPath Medicare", "", "Revshare"],
      ],
    },
  ],
  advertiser: [
    {
      name: "Tom",
      rows: [
        "Insurance",
        ["Harbor Mutual Direct", "https://harbormutual.example", "$24 per lead"],
        ["Cedar Ridge Auto", "", "Revshare"],
        "Home Services",
        ["Keystone Windows", "https://keystonewindows.example", "$52 per call"],
        ["Summit Solar Co", "", ""],
      ],
    },
    {
      name: "Sara",
      rows: [
        "Finance",
        ["Lighthouse Tax Help", "", "$40 per transfer"],
        ["Bluewater Credit Repair", "https://bluewatercredit.example", "Revshare"],
      ],
    },
    {
      name: "Jamal",
      rows: [
        "Legal",
        ["Marlow Injury Law", "", "$150 per call"],
        ["Fairfield Mass Tort Group", "", "Revshare"],
      ],
    },
  ],
};

export function seedBook(kind: WishKind): WishBook {
  let n = 0;
  const id = () => `w${++n}`;
  const sheets = SEED[kind].map((s) => ({
    id: id(),
    name: s.name,
    columns: [...WISH_COLUMNS],
    rows: s.rows.map((r) => (typeof r === "string" ? { id: id(), heading: true, cells: [r, "", ""] } : { id: id(), heading: false, cells: [...r] })),
  }));
  return { nextId: n + 1, sheets };
}

function mapSheet(book: WishBook, sheetId: string, fn: (s: WishSheet) => WishSheet): WishBook {
  return { ...book, sheets: book.sheets.map((s) => (s.id === sheetId ? fn(s) : s)) };
}

export function setCell(book: WishBook, sheetId: string, rowId: string, col: number, value: string): WishBook {
  return mapSheet(book, sheetId, (s) => ({ ...s, rows: s.rows.map((r) => (r.id === rowId ? { ...r, cells: r.cells.map((c, i) => (i === col ? value : c)) } : r)) }));
}
export function setColumnName(book: WishBook, sheetId: string, col: number, value: string): WishBook {
  return mapSheet(book, sheetId, (s) => ({ ...s, columns: s.columns.map((c, i) => (i === col ? value : c)) }));
}
/** Inserts an empty row after `afterIndex` (-1 puts it first). */
export function addRow(book: WishBook, sheetId: string, afterIndex: number): WishBook {
  const row = (s: WishSheet): WishRow => ({ id: `w${book.nextId}`, heading: false, cells: s.columns.map(() => "") });
  const next = mapSheet(book, sheetId, (s) => {
    const at = Math.min(Math.max(afterIndex + 1, 0), s.rows.length);
    return { ...s, rows: [...s.rows.slice(0, at), row(s), ...s.rows.slice(at)] };
  });
  return { ...next, nextId: book.nextId + 1 };
}
export function deleteRow(book: WishBook, sheetId: string, rowId: string): WishBook {
  return mapSheet(book, sheetId, (s) => ({ ...s, rows: s.rows.filter((r) => r.id !== rowId) }));
}
export function toggleHeading(book: WishBook, sheetId: string, rowId: string): WishBook {
  return mapSheet(book, sheetId, (s) => ({ ...s, rows: s.rows.map((r) => (r.id === rowId ? { ...r, heading: !r.heading } : r)) }));
}
export function addColumn(book: WishBook, sheetId: string): WishBook {
  return mapSheet(book, sheetId, (s) =>
    s.columns.length >= MAX_COLUMNS ? s : { ...s, columns: [...s.columns, `Column ${s.columns.length + 1}`], rows: s.rows.map((r) => ({ ...r, cells: [...r.cells, ""] })) },
  );
}
/** Removes a column and its cells; the last remaining column cannot be removed. */
export function deleteColumn(book: WishBook, sheetId: string, col: number): WishBook {
  return mapSheet(book, sheetId, (s) =>
    s.columns.length <= 1 ? s : { ...s, columns: s.columns.filter((_, i) => i !== col), rows: s.rows.map((r) => ({ ...r, cells: r.cells.filter((_, i) => i !== col) })) },
  );
}
export function addSheet(book: WishBook, name: string): WishBook {
  const sheet: WishSheet = { id: `w${book.nextId}`, name, columns: [...WISH_COLUMNS], rows: [0, 1, 2, 3, 4].map((i) => ({ id: `w${book.nextId + 1 + i}`, heading: false, cells: WISH_COLUMNS.map(() => "") })) };
  return { nextId: book.nextId + 6, sheets: [...book.sheets, sheet] };
}
export function renameSheet(book: WishBook, sheetId: string, name: string): WishBook {
  return mapSheet(book, sheetId, (s) => ({ ...s, name }));
}
/** The last remaining sheet cannot be removed. */
export function deleteSheet(book: WishBook, sheetId: string): WishBook {
  return book.sheets.length <= 1 ? book : { ...book, sheets: book.sheets.filter((s) => s.id !== sheetId) };
}

export function isWishBook(v: unknown): v is WishBook {
  if (typeof v !== "object" || v === null) return false;
  const b = v as { nextId?: unknown; sheets?: unknown };
  return (
    typeof b.nextId === "number" &&
    Array.isArray(b.sheets) &&
    b.sheets.length > 0 &&
    b.sheets.every((s: WishSheet) => typeof s?.id === "string" && typeof s.name === "string" && Array.isArray(s.columns) && Array.isArray(s.rows) && s.rows.every((r) => Array.isArray(r?.cells) && r.cells.length === s.columns.length))
  );
}

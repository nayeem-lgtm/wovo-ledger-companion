import { describe, expect, it } from "vitest";

import { addColumn, addRow, addSheet, deleteColumn, deleteRow, deleteSheet, isWishBook, seedBook, setCell, setColumnName, WISH_COLUMNS } from "@/lib/wishlist";

describe("wishlist sheets", () => {
  it("starts both wishlists with the same three columns", () => {
    for (const kind of ["affiliate", "advertiser"] as const) {
      const book = seedBook(kind);
      expect(isWishBook(book)).toBe(true);
      expect(book.sheets.every((s) => s.columns.join("|") === WISH_COLUMNS.join("|"))).toBe(true);
    }
  });

  it("edits any cell and any column name", () => {
    let book = seedBook("affiliate");
    const sheet = book.sheets[0]!;
    const row = sheet.rows[1]!;
    book = setCell(book, sheet.id, row.id, 2, "$50 per call");
    book = setColumnName(book, sheet.id, 0, "Offer");
    expect(book.sheets[0]!.rows[1]!.cells[2]).toBe("$50 per call");
    expect(book.sheets[0]!.columns[0]).toBe("Offer");
  });

  it("adds and deletes rows and columns while keeping every row as wide as the header", () => {
    let book = seedBook("advertiser");
    const id = book.sheets[0]!.id;
    const before = book.sheets[0]!.rows.length;
    book = addRow(book, id, 0);
    expect(book.sheets[0]!.rows.length).toBe(before + 1);
    expect(book.sheets[0]!.rows[1]!.cells).toEqual(["", "", ""]);
    book = addColumn(book, id);
    expect(book.sheets[0]!.columns.length).toBe(4);
    book = deleteColumn(book, id, 1);
    expect(book.sheets[0]!.columns).toEqual(["Offer Name", "Expected Payout for publisher", "Column 4"]);
    book = deleteRow(book, id, book.sheets[0]!.rows[1]!.id);
    expect(book.sheets[0]!.rows.length).toBe(before);
    expect(isWishBook(book)).toBe(true);
    expect(new Set(book.sheets.flatMap((s) => s.rows.map((r) => r.id))).size).toBe(book.sheets.flatMap((s) => s.rows).length);
  });

  it("never removes the last column or the last sheet", () => {
    let book = addSheet(seedBook("affiliate"), "New");
    const last = book.sheets.at(-1)!;
    book = deleteColumn(deleteColumn(deleteColumn(book, last.id, 0), last.id, 0), last.id, 0);
    expect(book.sheets.at(-1)!.columns.length).toBe(1);
    for (const s of [...book.sheets]) book = deleteSheet(book, s.id);
    expect(book.sheets.length).toBe(1);
  });
});

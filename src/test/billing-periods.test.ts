import { describe, expect, it } from "vitest";

import { basePeriod, computeDates, docView, partnerPeriods, previewRows } from "@/lib/acct/engine";
import { createSeed } from "@/lib/acct/seed";

const ANCHOR = "2026-11-30";

describe("billing periods and due dates", () => {
  it("Monthly Net 30 on the issue-date anchor: Dec 1–31, close and issue Jan 1, due Jan 31", () => {
    const p = basePeriod("monthly", "2026-12-14", ANCHOR);
    expect(p).toEqual({ start: "2026-12-01", end: "2026-12-31" });
    expect(computeDates({ netDays: 30, anchor: "issue_date" }, p.end)).toEqual({
      close: "2027-01-01",
      issue: "2027-01-01",
      due: "2027-01-31",
    });
  });

  it("Monthly Net 30 on the period-end anchor is due Jan 30", () => {
    expect(computeDates({ netDays: 30, anchor: "period_end" }, "2026-12-31").due).toBe("2027-01-30");
  });

  it("weekly periods run Monday to Sunday across the year end", () => {
    expect(basePeriod("weekly", "2027-01-01", ANCHOR)).toEqual({ start: "2026-12-28", end: "2027-01-03" });
  });

  it("bi-weekly periods are 14 days from the anchor", () => {
    expect(basePeriod("biweekly", "2026-12-20", ANCHOR)).toEqual({ start: "2026-12-14", end: "2026-12-27" });
  });

  it("twice-monthly periods are 1–15 and 16–month end, including a leap February", () => {
    expect(basePeriod("semimonthly", "2026-12-15", ANCHOR)).toEqual({ start: "2026-12-01", end: "2026-12-15" });
    expect(basePeriod("semimonthly", "2028-02-20", ANCHOR)).toEqual({ start: "2028-02-16", end: "2028-02-29" });
    expect(computeDates({ netDays: 1, anchor: "issue_date" }, "2028-02-29").issue).toBe("2028-03-01");
  });

  it("new terms cut the period at their effective date instead of re-cutting earlier ones", () => {
    const periods = partnerPeriods(
      {
        terms: { cycle: "weekly", netDays: 7, effectiveDate: "2027-01-05", anchor: "issue_date", currency: "USD" },
        termsHistory: [{ cycle: "monthly", netDays: 30, effectiveDate: "2026-01-01", anchor: "issue_date", currency: "USD" }],
      },
      "2026-12-01",
      "2027-01-08",
      ANCHOR,
    );
    expect(periods.map((p) => [p.start, p.end])).toEqual([
      ["2026-12-01", "2026-12-31"],
      ["2027-01-01", "2027-01-04"],
      ["2027-01-05", "2027-01-10"],
    ]);
  });
});

describe("billing preview", () => {
  const state = createSeed();
  const rows = previewRows(state);
  const row = (partnerId: string, start: string | null) => rows.find((r) => r.partnerId === partnerId && r.start === start);

  it("only closed periods are ready; the open one is not", () => {
    expect(row("b1", "2026-12-01")?.status).toBe("ready");
    expect(row("b1", "2027-01-01")?.status).toBe("open");
  });

  it("skips generation with an explicit reason", () => {
    expect(row("b5", null)?.reasonCode).toBe("terms");
    expect(row("p5", null)?.reasonCode).toBe("terms");
    expect(row("b4", "2026-12-01")?.reasonCode).toBe("prepaid");
    expect(row("p6", "2026-12-01")?.reasonCode).toBe("hold");
    expect(row("p8", "2026-12-01")?.reasonCode).toBe("mapping");
    expect(row("p7", "2026-12-28")?.reasonCode).toBe("stale");
  });

  it("a period that already has a document is not ready again", () => {
    expect(row("b2", "2026-12-21")?.status).toBe("generated");
  });

  it("publisher payable is the approved payout, below the buyer revenue for the same activity", () => {
    const ap = rows.filter((r) => r.side === "AP" && r.start === "2026-12-01" && r.end === "2026-12-31");
    const ar = rows.filter((r) => r.side === "AR" && r.start === "2026-12-01" && r.end === "2026-12-31");
    expect(ap.length).toBeGreaterThan(0);
    expect(ap.reduce((s, r) => s + r.net, 0)).toBeLessThan(ar.reduce((s, r) => s + r.net, 0));
  });

  it("overdue comes from the balance and the due date", () => {
    const partial = state.docs.find((d) => d.number === "INV-1031");
    expect(partial).toBeDefined();
    if (!partial) return;
    const v = docView(state, partial);
    expect(v.key).toBe("partial");
    expect(v.balance).toBe(58250);
    expect(v.overdue).toBe(true);
    expect(docView({ ...state, asOf: "2026-12-31" }, partial).overdue).toBe(false);
  });
});

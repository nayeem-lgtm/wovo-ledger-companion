import { describe, expect, it } from "vitest";

import { round2 } from "@/lib/acct/dates";
import { eventTotals } from "@/lib/acct/engine";
import { buildPnl, fmtAcct, pnlMonths } from "@/lib/acct/pnl";
import { createSeed } from "@/lib/acct/seed";

const sum = (rows: { amount: number }[]) => round2(rows.reduce((t, r) => t + r.amount, 0));

describe("profit and loss statement", () => {
  const state = { ...createSeed(), asOf: "2027-01-05" };
  const dec = buildPnl(state, "2026-12");
  const jan = buildPnl(state, "2027-01");

  it("every line equals the sum of its detail rows", () => {
    for (const l of [...dec.revenue, ...dec.cogs, ...dec.opex, ...jan.revenue, ...jan.cogs, ...jan.opex]) expect(l.amount).toBe(sum(l.rows));
  });

  it("totals follow the statement arithmetic", () => {
    expect(dec.totalRevenue).toBe(sum(dec.revenue));
    expect(dec.totalCogs).toBe(sum(dec.cogs));
    expect(dec.grossProfit).toBe(round2(dec.totalRevenue - dec.totalCogs));
    expect(dec.grossMargin).toBeCloseTo(dec.grossProfit / dec.totalRevenue, 10);
    expect(dec.totalOpex).toBe(sum(dec.opex));
    expect(dec.netBeforeTax).toBe(round2(dec.grossProfit - dec.totalOpex));
    expect(dec.incomeTax).toBe(round2(dec.netBeforeTax * 0.21));
    expect(dec.netProfit).toBe(round2(dec.netBeforeTax - dec.incomeTax));
  });

  it("revenue and publisher cost come from the demo network ledger for the month", () => {
    const t = eventTotals(state, "2026-12-01", "2026-12-31");
    expect(Math.abs(dec.totalRevenue - t.revenue)).toBeLessThan(0.05);
    expect(Math.abs(dec.totalCogs - t.payout)).toBeLessThan(0.05);
  });

  it("detail tabs reconcile to their statement lines", () => {
    const line = (k: string) => [...dec.revenue, ...dec.cogs, ...dec.opex].find((l) => l.key === k)?.amount;
    expect(line("rev_ringba")).toBe(sum(dec.revenueGroups.ringba));
    expect(line("rev_everflow")).toBe(sum(dec.revenueGroups.everflow));
    expect(line("cogs_pub")).toBe(round2(sum(dec.cosGroups.everflow) + sum(dec.cosGroups.ringba)));
  });

  it("payroll bonus is counted once: salary lines exclude it, the bonus line holds it", () => {
    const rows = dec.payroll.rows;
    const of = (c: string) => rows.filter((r) => r.country === c);
    const line = (k: string) => dec.opex.find((l) => l.key === k)?.amount;
    expect(line("sal_usa")).toBe(of("USA").reduce((t, r) => t + r.salary + r.commission, 0));
    expect(line("sal_bd")).toBe(of("BD").reduce((t, r) => t + r.salary + r.commission, 0));
    expect(line("bonus")).toBe(rows.reduce((t, r) => t + r.bonus, 0));
    expect((line("sal_usa") ?? 0) + (line("sal_bd") ?? 0) + (line("bonus") ?? 0)).toBe(rows.reduce((t, r) => t + r.gross, 0));
  });

  it("a month to date has no payroll yet and never taxes a loss", () => {
    expect(jan.partial).toBe(true);
    expect(jan.payroll.posted).toBe(false);
    expect(jan.opex.find((l) => l.key === "sal_usa")?.amount).toBe(0);
    const loss = buildPnl({ ...state, asOf: "2027-01-01" }, "2027-01");
    if (loss.netBeforeTax <= 0) expect(loss.incomeTax).toBe(0);
  });

  it("lists months with ledger activity and formats negatives in parentheses", () => {
    expect(pnlMonths(state)).toEqual(["2027-01", "2026-12"]);
    expect(fmtAcct(-1234.5)).toBe("(1,234.50)");
  });
});

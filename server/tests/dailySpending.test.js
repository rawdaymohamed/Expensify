import { describe, expect, it } from "vitest";
import { fillDailySpending, parseSpendingRange } from "../utils/dailySpending.js";

describe("Daily spending totals", () => {
  it("fills zero-spend days, includes both boundaries, and totals fractional amounts", () => {
    const result = fillDailySpending([
      { date: "2026-12-01", totalAmount: 10.1 },
      { date: "2026-12-03", totalAmount: 20.2 },
    ], { startDate: "2026-12-01", endDate: "2026-12-04" });
    expect(result.dailySpending).toEqual([
      { date: "2026-12-01", totalAmount: 10.1 },
      { date: "2026-12-02", totalAmount: 0 },
      { date: "2026-12-03", totalAmount: 20.2 },
      { date: "2026-12-04", totalAmount: 0 },
    ]);
    expect(result.totalExpense).toBe(30.3);
  });

  it("uses the first and last expense dates for all-time, filling gaps", () => {
    const result = fillDailySpending([
      { date: "2026-11-30", totalAmount: 5 },
      { date: "2026-12-02", totalAmount: 10 },
    ], {});
    expect(result.startDate).toBe("2026-11-30");
    expect(result.endDate).toBe("2026-12-02");
    expect(result.dailySpending).toHaveLength(3);
    expect(result.totalExpense).toBe(15);
  });

  it("returns predictable totals for empty history and single-day periods", () => {
    expect(fillDailySpending([], {})).toEqual({
      dailySpending: [], startDate: null, endDate: null, totalExpense: 0,
    });
    expect(fillDailySpending([], {
      startDate: "2026-12-01", endDate: "2026-12-01",
    }).dailySpending).toEqual([{ date: "2026-12-01", totalAmount: 0 }]);
  });

  it("keeps dates continuous across daylight-saving and leap-day boundaries", () => {
    expect(fillDailySpending([], {
      startDate: "2026-03-07", endDate: "2026-03-10",
    }).dailySpending).toHaveLength(4);
    expect(fillDailySpending([], {
      startDate: "2024-02-28", endDate: "2024-03-01",
    }).dailySpending.map((day) => day.date)).toEqual(["2024-02-28", "2024-02-29", "2024-03-01"]);
  });
});

describe("Spending date ranges", () => {
  it.each([
    { startDate: "invalid" },
    { startDate: "2026-02-30" },
    { endDate: "2026-13-01" },
    { startDate: "2026-12-03", endDate: "2026-12-01" },
    { startDate: ["2026-12-01"] },
  ])("rejects invalid or reversed ranges: %j", (range) => {
    expect(() => parseSpendingRange(range)).toThrow();
  });
});

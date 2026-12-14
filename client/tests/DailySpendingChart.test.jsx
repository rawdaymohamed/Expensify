import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DailySpendingChart from "../src/components/DailySpendingChart.jsx";
import { useGetDailySpendingQuery } from "../src/features/api/transactionApi.js";

vi.mock("../src/features/api/transactionApi.js", () => ({ useGetDailySpendingQuery: vi.fn() }));

const data = {
  startDate: "2026-12-01", endDate: "2026-12-03", totalExpense: 50,
  dailySpending: [
    { date: "2026-12-01", totalAmount: 10 },
    { date: "2026-12-02", totalAmount: 0 },
    { date: "2026-12-03", totalAmount: 40 },
  ],
};
let query;

beforeEach(() => {
  query = { currentData: data, isFetching: false, isError: false, refetch: vi.fn() };
  vi.mocked(useGetDailySpendingQuery).mockImplementation(() => query);
});

describe("Daily spending chart", () => {
  it("shows the total, date range, currency, and highest spending day", () => {
    render(<DailySpendingChart periodLabel="This month" />);
    expect(screen.getByText("Daily spending")).toBeInTheDocument();
    expect(screen.getByText("This month expenses, one day at a time.")).toBeInTheDocument();
    expect(screen.getByText("Dec 1, 2026 – Dec 3, 2026 · USD")).toBeInTheDocument();
    expect(screen.getByText("$50.00")).toBeInTheDocument();
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "Dec 3, 2026: $40.00 spent");
  });

  it("supports keyboard exploration including zero-spend days and range boundaries", async () => {
    const user = userEvent.setup();
    render(<DailySpendingChart />);
    const chart = screen.getByRole("slider");
    chart.focus();
    await user.keyboard("{ArrowLeft}");
    expect(chart).toHaveAttribute("aria-valuetext", "Dec 2, 2026: $0.00 spent");
    await user.keyboard("{Home}{ArrowLeft}");
    expect(chart).toHaveAttribute("aria-valuenow", "1");
    await user.keyboard("{End}{ArrowRight}");
    expect(chart).toHaveAttribute("aria-valuenow", "3");
  });

  it("supports hovering and tapping to inspect a day", () => {
    render(<DailySpendingChart />);
    const chart = screen.getByRole("slider");
    vi.spyOn(chart, "getBoundingClientRect").mockReturnValue({ left: 0, width: 640 });
    // MouseEvent supplies coordinates in jsdom, which has no native PointerEvent.
    fireEvent(chart, new MouseEvent("pointermove", { bubbles: true, clientX: 8 }));
    expect(chart).toHaveAttribute("aria-valuetext", "Dec 1, 2026: $10.00 spent");
    fireEvent(chart, new MouseEvent("pointerdown", { bubbles: true, clientX: 320 }));
    expect(chart).toHaveAttribute("aria-valuetext", "Dec 2, 2026: $0.00 spent");
  });

  it("provides an accessible table with every daily total", async () => {
    const user = userEvent.setup();
    render(<DailySpendingChart />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "View daily totals" }));
    const table = screen.getByRole("table", { name: "Daily spending in USD" });
    expect(within(table).getAllByRole("row")).toHaveLength(4);
    expect(within(table).getByText("$0.00")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hide daily totals" }));
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows loading instead of stale results when the selected period changes", () => {
    const firstFilters = { startDate: "2026-12-01", endDate: "2026-12-03" };
    const nextFilters = { startDate: "2026-11-01", endDate: "2026-11-30" };
    const { rerender } = render(<DailySpendingChart filters={firstFilters} />);
    query = { ...query, currentData: undefined, data, isFetching: true };
    rerender(<DailySpendingChart filters={nextFilters} periodLabel="Last month" />);
    expect(useGetDailySpendingQuery).toHaveBeenLastCalledWith(nextFilters);
    expect(screen.getByRole("status", { name: "Loading daily spending" })).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.queryByText("$50.00")).not.toBeInTheDocument();
  });

  it("distinguishes an empty period from a failed request", () => {
    query.currentData = { ...data, totalExpense: 0, dailySpending: [] };
    render(<DailySpendingChart />);
    expect(screen.getByText("No expenses in this period")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });

  it("allows retrying a failed request", async () => {
    const user = userEvent.setup();
    query.isError = true;
    render(<DailySpendingChart />);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load daily spending.");
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(query.refetch).toHaveBeenCalledTimes(1);
  });

  it("renders a single expense day and safely updates after a deletion", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<DailySpendingChart />);
    query.currentData = { ...data, totalExpense: 10, dailySpending: data.dailySpending.slice(0, 1) };
    rerender(<DailySpendingChart />);
    const chart = screen.getByRole("slider");
    chart.focus();
    await user.keyboard("{ArrowRight}{ArrowLeft}");
    expect(chart).toHaveAttribute("aria-valuetext", "Dec 1, 2026: $10.00 spent");
    expect(chart.querySelector("polyline").getAttribute("points")).not.toMatch(/NaN|Infinity/);
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TransactionSummary from "../src/components/TransactionSummary.jsx";
import { useGetSummaryQuery } from "../src/features/api/transactionApi.js";

vi.mock("../src/features/api/transactionApi.js", () => ({ useGetSummaryQuery: vi.fn() }));
let query;

beforeEach(() => {
  query = {
    currentData: { summary: { income: 200, expense: 350, balance: -150 } },
    isFetching: false, isError: false, refetch: vi.fn(),
  };
  vi.mocked(useGetSummaryQuery).mockImplementation(() => query);
});

describe("Financial summary", () => {
  it("labels income, expenses, and negative net cash flow accurately", () => {
    render(<TransactionSummary periodLabel="This month" />);
    expect(screen.getByText("Income")).toBeInTheDocument();
    expect(screen.getByText("Expenses")).toBeInTheDocument();
    expect(screen.getByText("Net cash flow")).toBeInTheDocument();
    expect(screen.getByText("$200.00")).toBeInTheDocument();
    expect(screen.getByText("$350.00")).toBeInTheDocument();
    expect(screen.getByText("-$150.00")).toBeInTheDocument();
    expect(screen.getByText("This month · Income minus expenses")).toBeInTheDocument();
    expect(screen.queryByText("Balance")).not.toBeInTheDocument();
  });

  it("does not show previous-period totals while a new period is loading", () => {
    query = { ...query, currentData: undefined, data: query.currentData, isFetching: true };
    render(<TransactionSummary periodLabel="Last month" />);
    expect(screen.getByRole("status", { name: "Loading financial summary" })).toBeInTheDocument();
    expect(screen.queryByText("$200.00")).not.toBeInTheDocument();
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
  });

  it("provides a retry action when totals cannot be loaded", async () => {
    const user = userEvent.setup();
    query.isError = true;
    render(<TransactionSummary />);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load financial summary.");
    await user.click(screen.getByRole("button", { name: "Retry summary" }));
    expect(query.refetch).toHaveBeenCalledTimes(1);
  });

  it("shows zero totals for a successfully loaded empty period", () => {
    query.currentData.summary = { income: 0, expense: 0, balance: 0 };
    render(<TransactionSummary />);
    expect(screen.getAllByText("$0.00")).toHaveLength(3);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});

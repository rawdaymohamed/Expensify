import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Home from "../src/pages/Home.jsx";
import authReducer from "../src/features/auth/authSlice.js";
import {
  useGetSummaryQuery, useGetCategoryBreakdownQuery, useGetDailySpendingQuery,
  useGetTransactionsQuery, useDeleteTransactionMutation,
} from "../src/features/api/transactionApi.js";

vi.mock("../src/features/api/transactionApi.js", () => ({
  useGetSummaryQuery: vi.fn(),
  useGetCategoryBreakdownQuery: vi.fn(),
  useGetDailySpendingQuery: vi.fn(),
  useGetTransactionsQuery: vi.fn(),
  useDeleteTransactionMutation: vi.fn(),
}));

let transactionQuery;
let deleteTransaction;
const monthFilters = { startDate: "2026-12-01", endDate: "2026-12-14" };
const food = { _id: "food-1", category: "Food", type: "expense", amount: 25, date: "2026-12-14", note: "Lunch" };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 14, 12));
  vi.mocked(useGetSummaryQuery).mockReturnValue({
    currentData: { summary: { income: 1000, expense: 25, balance: 975 } }, isFetching: false,
  });
  vi.mocked(useGetCategoryBreakdownQuery).mockReturnValue({
    currentData: { breakdown: [{ category: "Food", totalAmount: 25 }], totalExpense: 25 }, isFetching: false,
  });
  vi.mocked(useGetDailySpendingQuery).mockReturnValue({
    currentData: { dailySpending: [], totalExpense: 0 }, isFetching: false,
  });
  transactionQuery = {
    currentData: { transactions: [food, { _id: "salary-1", category: "Salary", type: "income", amount: 1000, date: "2026-12-01", note: "" }], pages: 2 },
    isFetching: false, isError: false, refetch: vi.fn(),
  };
  vi.mocked(useGetTransactionsQuery).mockImplementation(() => transactionQuery);
  deleteTransaction = vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) });
  vi.mocked(useDeleteTransactionMutation).mockReturnValue([deleteTransaction, { isLoading: false }]);
});

const renderHome = () => {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: { token: "session-token", user: { name: "Rawda" } } },
  });
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/add-transaction" element={<h1>Add transaction page</h1>} />
          <Route path="/update-transaction/:id" element={<h1>Edit transaction page</h1>} />
          <Route path="/login" element={<h1>Sign in</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return store;
};

describe("Dashboard layout and actions", () => {
  it("defaults to this month and shows financial summary, insights, and compact transactions", () => {
    renderHome();
    expect(screen.getByRole("heading", { level: 1, name: "Overview" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Date range" })).toHaveValue("thisMonth");
    expect(screen.getByRole("region", { name: "Financial summary" })).toHaveTextContent("Net cash flow");
    const insights = screen.getByRole("region", { name: "Spending insights" });
    expect(within(insights).getByText("Daily spending")).toBeInTheDocument();
    expect(within(insights).getByText("Spending by category")).toBeInTheDocument();
    const rows = screen.getByRole("list", { name: "Transactions" });
    expect(within(rows).getAllByRole("listitem")).toHaveLength(2);
    expect(within(rows).getByText("Lunch")).toBeInTheDocument();
    expect(within(rows).getByLabelText("Expense amount $25.00")).toHaveTextContent("-$25.00");
    expect(within(rows).getByLabelText("Income amount $1,000.00")).toHaveTextContent("+$1,000.00");
    expect(screen.queryByText("No note")).not.toBeInTheDocument();
    for (const hook of [useGetSummaryQuery, useGetCategoryBreakdownQuery, useGetDailySpendingQuery]) {
      expect(hook).toHaveBeenLastCalledWith(monthFilters);
    }
  });

  it("keeps every dashboard section on the selected date range", async () => {
    const user = userEvent.setup();
    renderHome();
    await user.selectOptions(screen.getByRole("combobox", { name: "Date range" }), "lastMonth");
    const lastMonth = { startDate: "2026-11-01", endDate: "2026-11-30" };
    for (const hook of [useGetSummaryQuery, useGetCategoryBreakdownQuery, useGetDailySpendingQuery]) {
      expect(hook).toHaveBeenLastCalledWith(lastMonth);
    }
    expect(useGetTransactionsQuery).toHaveBeenLastCalledWith(expect.objectContaining(lastMonth));
    expect(screen.getByRole("region", { name: "Recent transactions" })).toHaveTextContent("Last month activity");
    await user.selectOptions(screen.getByRole("combobox", { name: "Date range" }), "all");
    expect(useGetDailySpendingQuery).toHaveBeenLastCalledWith({ startDate: undefined, endDate: undefined });
    expect(screen.queryByText(/Review your all-time balance/)).not.toBeInTheDocument();
  });

  it.each([0, 1])("opens the add page from add control %i", async (index) => {
    const user = userEvent.setup();
    renderHome();
    await user.click(screen.getAllByRole("button", { name: "Add transaction" })[index]);
    expect(screen.getByRole("heading", { name: "Add transaction page" })).toBeInTheDocument();
  });

  it("allows keyboard access to transaction editing through its action menu", async () => {
    const user = userEvent.setup();
    renderHome();
    screen.getByRole("button", { name: "Actions for Food transaction" }).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menuitem", { name: "Edit transaction" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("heading", { name: "Edit transaction page" })).toBeInTheDocument();
  });

  it("requires confirmation before deleting and supports cancelling", async () => {
    const user = userEvent.setup();
    renderHome();
    await user.click(screen.getByRole("button", { name: "Actions for Food transaction" }));
    await user.click(screen.getByRole("menuitem", { name: "Delete transaction" }));
    expect(deleteTransaction).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Actions for Food transaction" }));
    await user.click(screen.getByRole("menuitem", { name: "Delete transaction" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
    expect(deleteTransaction).toHaveBeenCalledWith("food-1");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("resets pagination on a period change while preserving search and type filters", async () => {
    const user = userEvent.setup();
    renderHome();
    const search = screen.getByRole("searchbox", { name: "Search transactions by category or note" });
    await user.type(search, "Lunch");
    await vi.waitFor(() => expect(useGetTransactionsQuery).toHaveBeenLastCalledWith(expect.objectContaining({ q: "Lunch" })));
    await user.click(within(screen.getByRole("group", { name: "Filter transactions by type" })).getByRole("button", { name: "Expense" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(useGetTransactionsQuery).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Date range" }), "lastMonth");
    expect(search).toHaveValue("Lunch");
    expect(useGetTransactionsQuery).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, q: "Lunch", type: "expense", startDate: "2026-11-01" }));
  });

  it("keeps dashboard sections available when transactions are loading or fail", async () => {
    const user = userEvent.setup();
    transactionQuery = { ...transactionQuery, currentData: undefined, isFetching: true };
    const store = renderHome();
    expect(screen.getByRole("status", { name: "Loading transactions" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Financial summary" })).toBeInTheDocument();
    transactionQuery = { ...transactionQuery, isFetching: false, isError: true, error: { data: { message: "Service unavailable" } } };
    await user.selectOptions(screen.getByRole("combobox", { name: "Date range" }), "lastMonth");
    expect(screen.getByRole("alert")).toHaveTextContent("Service unavailable");
    await user.click(screen.getByRole("button", { name: "Retry transactions" }));
    expect(transactionQuery.refetch).toHaveBeenCalledTimes(1);
    expect(store.getState().auth.token).toBe("session-token");
  });

  it("offers a first-transaction action for an empty period", async () => {
    const user = userEvent.setup();
    transactionQuery.currentData = { transactions: [], pages: 0 };
    renderHome();
    const section = screen.getByRole("region", { name: "Recent transactions" });
    expect(within(section).getByText("No transactions in this period")).toBeInTheDocument();
    await user.click(within(section).getByRole("button", { name: "Add transaction" }));
    expect(screen.getByRole("heading", { name: "Add transaction page" })).toBeInTheDocument();
  });

  it("logs out from the account menu", async () => {
    const user = userEvent.setup();
    const store = renderHome();
    await user.click(screen.getByRole("button", { name: "Account menu" }));
    await user.click(screen.getByRole("menuitem", { name: "Log out" }));
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(store.getState().auth).toEqual({ token: null, user: null });
  });
});

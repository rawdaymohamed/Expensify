import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import App from "../src/App.jsx";
import authReducer from "../src/features/auth/authSlice.js";
import { mockSystemTheme } from "./helpers/systemTheme.js";
import {
  useGetSummaryQuery, useGetCategoryBreakdownQuery, useGetDailySpendingQuery,
  useGetTransactionsQuery, useDeleteTransactionMutation, useCreateTransactionMutation,
  useGetTransactionByIdQuery, useUpdateTransactionMutation,
} from "../src/features/api/transactionApi.js";
import { useLoginMutation, useRegisterMutation } from "../src/features/api/authApi.js";

vi.mock("../src/features/api/transactionApi.js", () => ({
  useGetSummaryQuery: vi.fn(), useGetCategoryBreakdownQuery: vi.fn(),
  useGetDailySpendingQuery: vi.fn(), useGetTransactionsQuery: vi.fn(),
  useDeleteTransactionMutation: vi.fn(), useCreateTransactionMutation: vi.fn(),
  useGetTransactionByIdQuery: vi.fn(), useUpdateTransactionMutation: vi.fn(),
}));
vi.mock("../src/features/api/authApi.js", () => ({ useLoginMutation: vi.fn(), useRegisterMutation: vi.fn() }));

let createTransaction;
let editQuery;
const transaction = { _id: "transaction-1", type: "expense", category: "Food", amount: 25, date: "2026-12-14", note: "Lunch" };

beforeEach(() => {
  mockSystemTheme();
  vi.mocked(useGetSummaryQuery).mockReturnValue({ currentData: { summary: { income: 100, expense: 25, balance: 75 } } });
  vi.mocked(useGetCategoryBreakdownQuery).mockReturnValue({ currentData: { breakdown: [{ category: "Food", totalAmount: 25 }], totalExpense: 25 } });
  vi.mocked(useGetDailySpendingQuery).mockReturnValue({ currentData: {
    dailySpending: [{ date: transaction.date, totalAmount: 25 }],
    startDate: transaction.date, endDate: transaction.date, totalExpense: 25,
  } });
  vi.mocked(useGetTransactionsQuery).mockReturnValue({ currentData: { transactions: [transaction], pages: 1 } });
  vi.mocked(useDeleteTransactionMutation).mockReturnValue([vi.fn(), { isLoading: false }]);
  createTransaction = vi.fn();
  vi.mocked(useCreateTransactionMutation).mockReturnValue([createTransaction, { isLoading: false }]);
  editQuery = { data: { transaction }, isLoading: false, isError: false, refetch: vi.fn() };
  vi.mocked(useGetTransactionByIdQuery).mockImplementation(() => editQuery);
  vi.mocked(useUpdateTransactionMutation).mockReturnValue([vi.fn(), { isLoading: false }]);
  vi.mocked(useLoginMutation).mockReturnValue([vi.fn(), { isLoading: false }]);
  vi.mocked(useRegisterMutation).mockReturnValue([vi.fn(), { isLoading: false }]);
});

const renderPage = (path) => {
  const isPublic = path === "/login" || path === "/register";
  const token = isPublic ? null : `header.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }))}.signature`;
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: { token, user: isPublic ? null : { name: "Test User" } } },
  });
  return render(<Provider store={store}><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></Provider>);
};

const chooseTheme = async (user, label) => {
  await user.click(screen.getByRole("button", { name: "Color theme" }));
  await user.click(screen.getByRole("menuitemradio", { name: label }));
};

describe.each(["/", "/login", "/register", "/add-transaction", "/update-transaction/transaction-1"])("Themes on %s", (path) => {
  it("restores dark mode and allows switching back to light mode", async () => {
    const user = userEvent.setup();
    localStorage.setItem("expensify-theme", "dark");
    renderPage(path);
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
    await chooseTheme(user, "Light");
    expect(document.documentElement).toHaveClass("light");
    expect(document.documentElement).not.toHaveClass("dark");
    expect(localStorage.getItem("expensify-theme")).toBe("light");
  });
});

describe("Themes across page states", () => {
  it("preserves an unsaved transaction when changing the theme", async () => {
    const user = userEvent.setup();
    renderPage("/add-transaction");
    await user.type(screen.getByRole("spinbutton", { name: "Amount" }), "42.50");
    await user.click(screen.getByRole("button", { name: "Food" }));
    await chooseTheme(user, "Dark");
    expect(screen.getByRole("spinbutton", { name: "Amount" })).toHaveValue(42.5);
    expect(screen.getByRole("button", { name: "Food" })).toHaveAttribute("aria-pressed", "true");
    expect(createTransaction).not.toHaveBeenCalled();
    expect(document.documentElement).toHaveClass("dark");
  });

  it("keeps the theme through navigation and logout", async () => {
    const user = userEvent.setup();
    renderPage("/add-transaction");
    await chooseTheme(user, "Dark");
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
    await user.click(screen.getByRole("button", { name: "Account menu" }));
    await user.click(screen.getByRole("menuitem", { name: "Log out" }));
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("expensify-theme")).toBe("dark");
  });

  it.each(["loading", "error"])("keeps the theme selector available while the edit page is in its %s state", async (state) => {
    const user = userEvent.setup();
    editQuery = { ...editQuery, data: undefined, isLoading: state === "loading", isError: state === "error" };
    renderPage("/update-transaction/transaction-1");
    await chooseTheme(user, "Dark");
    expect(document.documentElement).toHaveClass("dark");
    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
    if (state === "error") expect(screen.getByText("Failed to load transaction")).toBeInTheDocument();
  });

  it("keeps authentication errors readable while changing themes", async () => {
    const user = userEvent.setup();
    vi.mocked(useLoginMutation).mockReturnValue([vi.fn(), { isLoading: false, error: { data: { message: "Invalid credentials" } } }]);
    renderPage("/login");
    await chooseTheme(user, "Dark");
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid credentials");
    expect(screen.getByRole("textbox", { name: "Email address" })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
  });
});

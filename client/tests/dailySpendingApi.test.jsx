import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../src/features/auth/authSlice.js";

let store;
let transactionApi;
let requests;

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("VITE_API_URL", "https://api.example.test");
  requests = [];
  vi.stubGlobal("fetch", vi.fn(async (request) => {
    requests.push(request);
    return Response.json(request.method === "GET"
      ? { dailySpending: [], totalExpense: 0, startDate: null, endDate: null }
      : { message: "Saved" });
  }));
  ({ transactionApi } = await import("../src/features/api/transactionApi.js"));
  store = configureStore({
    reducer: { auth: authReducer, [transactionApi.reducerPath]: transactionApi.reducer },
    preloadedState: { auth: { token: "test-token", user: null } },
    middleware: (defaults) => defaults().concat(transactionApi.middleware),
  });
});

afterEach(() => {
  store.dispatch(transactionApi.util.resetApiState());
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Daily spending API", () => {
  it("sends date filters and authorization without transaction pagination or search filters", async () => {
    await store.dispatch(transactionApi.endpoints.getDailySpending.initiate({
      startDate: "2026-12-01", endDate: "2026-12-14", page: 2, q: "Food", type: "income",
    })).unwrap();
    expect(requests).toHaveLength(1);
    const url = new URL(requests[0].url);
    expect(url.pathname).toBe("/transactions/daily-spending");
    expect(Object.fromEntries(url.searchParams)).toEqual({ startDate: "2026-12-01", endDate: "2026-12-14" });
    expect(requests[0].headers.get("authorization")).toBe("Bearer test-token");
  });

  it("supports the all-time period without undefined query parameters", async () => {
    await store.dispatch(transactionApi.endpoints.getDailySpending.initiate()).unwrap();
    expect(requests[0].url).toBe("https://api.example.test/transactions/daily-spending");
  });

  it.each(["createTransaction", "updateTransaction", "deleteTransaction"])(
    "refreshes a subscribed chart after %s", async (endpoint) => {
      await store.dispatch(transactionApi.endpoints.getDailySpending.initiate()).unwrap();
      const payload = endpoint === "deleteTransaction" ? "transaction-1"
        : endpoint === "updateTransaction" ? { id: "transaction-1", transactionData: { amount: 25 } }
          : { amount: 25, type: "expense" };
      await store.dispatch(transactionApi.endpoints[endpoint].initiate(payload)).unwrap();
      await vi.waitFor(() => {
        expect(requests.filter((request) => request.method === "GET")).toHaveLength(2);
      });
    },
  );
});

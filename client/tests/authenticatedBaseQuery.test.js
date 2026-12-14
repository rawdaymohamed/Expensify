import { describe, expect, it, vi } from "vitest";
import { configureStore } from "@reduxjs/toolkit";
import authReducer, { signedIn } from "../src/features/auth/authSlice.js";
import { createAuthenticatedBaseQuery } from "../src/features/api/authenticatedBaseQuery.js";

const setup = () => {
  const store = configureStore({ reducer: { auth: authReducer } });
  store.dispatch(signedIn({ token: "current-token", user: { id: "user-1" } }));
  const controller = new AbortController();
  return {
    store,
    query: () => createAuthenticatedBaseQuery("https://api.example.test")(
      "/transactions",
      { ...store, signal: controller.signal, abort: () => controller.abort() },
      {},
    ),
  };
};

describe("Authenticated requests", () => {
  it("sends the JWT and clears the active session on a 401 response", async () => {
    vi.stubGlobal("fetch", vi.fn(async (request) => {
      expect(request.headers.get("authorization")).toBe("Bearer current-token");
      return Response.json({ message: "Token expired" }, { status: 401 });
    }));
    const { store, query } = setup();
    const result = await query();
    expect(result.error.status).toBe(401);
    expect(store.getState().auth).toEqual({ token: null, user: null });
  });

  it("does not log out for ordinary server errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ message: "Unavailable" }, { status: 500 })));
    const { store, query } = setup();
    const result = await query();
    expect(result.error.status).toBe(500);
    expect(store.getState().auth.token).toBe("current-token");
  });

  it("does not log out for network failures", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const { store, query } = setup();
    const result = await query();
    expect(result.error.status).toBe("FETCH_ERROR");
    expect(store.getState().auth.token).toBe("current-token");
  });

  it("ignores a late 401 belonging to a previous session", async () => {
    let respond;
    let markStarted;
    const started = new Promise((resolve) => { markStarted = resolve; });
    vi.stubGlobal("fetch", vi.fn(() => new Promise((resolve) => {
      respond = resolve;
      markStarted();
    })));
    const { store, query } = setup();
    const pending = query();
    await started;
    store.dispatch(signedIn({ token: "new-token", user: { id: "user-2" } }));
    respond(Response.json({ message: "Token expired" }, { status: 401 }));
    await pending;
    expect(store.getState().auth.token).toBe("new-token");
  });
});

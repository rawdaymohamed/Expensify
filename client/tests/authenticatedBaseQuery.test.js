import assert from "node:assert/strict";
import { test } from "node:test";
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

test("a protected request sends the JWT and a 401 clears the active session", async (t) => {
  t.mock.method(globalThis, "fetch", async (request) => {
    assert.equal(request.headers.get("authorization"), "Bearer current-token");
    return Response.json({ message: "Token expired" }, { status: 401 });
  });
  const { store, query } = setup();
  const result = await query();
  assert.equal(result.error.status, 401);
  assert.deepEqual(store.getState().auth, { token: null, user: null });
});

test("ordinary server errors do not log the user out", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ message: "Unavailable" }, { status: 500 }));
  const { store, query } = setup();
  const result = await query();
  assert.equal(result.error.status, 500);
  assert.equal(store.getState().auth.token, "current-token");
});

test("network failures do not log the user out", async (t) => {
  t.mock.method(globalThis, "fetch", async () => { throw new TypeError("Failed to fetch"); });
  const { store, query } = setup();
  const result = await query();
  assert.equal(result.error.status, "FETCH_ERROR");
  assert.equal(store.getState().auth.token, "current-token");
});

test("a late 401 from an old session cannot log out a newly signed-in user", async (t) => {
  let respond;
  t.mock.method(globalThis, "fetch", () => new Promise((resolve) => { respond = resolve; }));
  const { store, query } = setup();
  const pending = query();
  // Wait until fetch has captured the original request before changing sessions.
  while (!respond) await new Promise((resolve) => setTimeout(resolve, 0));
  store.dispatch(signedIn({ token: "new-token", user: { id: "user-2" } }));
  respond(Response.json({ message: "Token expired" }, { status: 401 }));
  await pending;
  assert.equal(store.getState().auth.token, "new-token");
});

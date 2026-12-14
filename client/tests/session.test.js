import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { test } from "node:test";
import {
  getTokenExpiration,
  readStoredSession,
  watchSessionExpiration,
} from "../src/features/auth/session.js";

const jwt = (payload) => `header.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.signature`;

const storageWith = (values) => {
  const entries = new Map(Object.entries(values));
  return {
    getItem: (key) => entries.get(key) ?? null,
    removeItem: (key) => entries.delete(key),
  };
};

test("a valid stored session survives a reload", () => {
  const token = jwt({ exp: Math.floor(Date.now() / 1000) + 60 });
  const user = { id: "user-1", name: "Rawda" };
  const storage = storageWith({ token, user: JSON.stringify(user) });
  assert.deepEqual(readStoredSession(storage), { token, user });
});

test("expired, malformed, or missing-expiry tokens clear both stored credentials", () => {
  for (const token of [jwt({ exp: 1 }), "broken-token", jwt({}), jwt({ exp: "9999999999" }), null]) {
    const storage = storageWith({ token, user: '{"id":"old-user"}' });
    assert.deepEqual(readStoredSession(storage), { token: null, user: null });
    assert.equal(storage.getItem("token"), null);
    assert.equal(storage.getItem("user"), null);
  }
});

test("JWT expiry is converted from seconds to milliseconds", () => {
  assert.equal(getTokenExpiration(jwt({ exp: 1234 })), 1234000);
});

const setupClock = (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 100000 });
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
};

test("an idle session expires without making any API request", (t) => {
  setupClock(t);
  let logouts = 0;
  const stop = watchSessionExpiration(jwt({ exp: 102 }), () => logouts++);
  t.mock.timers.tick(1999);
  assert.equal(logouts, 0);
  t.mock.timers.tick(1);
  assert.equal(logouts, 1);
  window.dispatchEvent(new Event("focus"));
  assert.equal(logouts, 1);
  stop();
});

test("returning to a suspended tab checks expiry immediately", (t) => {
  setupClock(t);
  let logouts = 0;
  const stop = watchSessionExpiration(jwt({ exp: 102 }), () => logouts++);
  t.mock.timers.setTime(103000);
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(logouts, 1);
  stop();
});

test("cleaning up a session cancels its old expiry timer and listeners", (t) => {
  setupClock(t);
  let logouts = 0;
  const stop = watchSessionExpiration(jwt({ exp: 102 }), () => logouts++);
  stop();
  t.mock.timers.tick(5000);
  window.dispatchEvent(new Event("focus"));
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(logouts, 0);
});

test("long-lived tokens are rescheduled without overflowing browser timeouts", (t) => {
  setupClock(t);
  let logouts = 0;
  const duration = 30 * 24 * 60 * 60 * 1000;
  const stop = watchSessionExpiration(jwt({ exp: (Date.now() + duration) / 1000 }), () => logouts++);
  t.mock.timers.tick(2 ** 31 - 1);
  assert.equal(logouts, 0);
  t.mock.timers.tick(duration - (2 ** 31 - 1));
  assert.equal(logouts, 1);
  stop();
});

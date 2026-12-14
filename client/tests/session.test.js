import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getTokenExpiration,
  readStoredSession,
  watchSessionExpiration,
} from "../src/features/auth/session.js";

const jwt = (payload) => `header.${btoa(JSON.stringify(payload))}.signature`;
let stopWatching;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(100000);
});

afterEach(() => {
  stopWatching?.();
  stopWatching = undefined;
});

describe("Stored sessions", () => {
  it("preserves a valid session after a reload", () => {
    const token = jwt({ exp: 160 });
    const user = { id: "user-1", name: "Rawda" };
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    expect(readStoredSession(localStorage)).toEqual({ token, user });
  });

  it.each([
    ["expired", jwt({ exp: 1 })],
    ["malformed", "broken-token"],
    ["missing expiry", jwt({})],
    ["invalid expiry", jwt({ exp: "9999999999" })],
    ["missing token", null],
  ])("clears both credentials when the token is %s", (_label, token) => {
    if (token) localStorage.setItem("token", token);
    localStorage.setItem("user", '{"id":"old-user"}');
    expect(readStoredSession(localStorage)).toEqual({ token: null, user: null });
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
  });

  it("converts JWT expiry from seconds to milliseconds", () => {
    expect(getTokenExpiration(jwt({ exp: 1234 }))).toBe(1234000);
  });
});

describe("Session expiration", () => {
  it("expires an idle session without an API request", () => {
    const onExpire = vi.fn();
    stopWatching = watchSessionExpiration(jwt({ exp: 102 }), onExpire);
    vi.advanceTimersByTime(1999);
    expect(onExpire).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onExpire).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event("focus"));
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("checks expiry immediately when returning to a suspended tab", () => {
    const onExpire = vi.fn();
    stopWatching = watchSessionExpiration(jwt({ exp: 102 }), onExpire);
    vi.setSystemTime(103000);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("cancels the old timer and listeners when a session is cleaned up", () => {
    const onExpire = vi.fn();
    stopWatching = watchSessionExpiration(jwt({ exp: 102 }), onExpire);
    stopWatching();
    vi.advanceTimersByTime(5000);
    window.dispatchEvent(new Event("focus"));
    document.dispatchEvent(new Event("visibilitychange"));
    expect(onExpire).not.toHaveBeenCalled();
  });

  it("reschedules long-lived tokens without overflowing browser timeouts", () => {
    const onExpire = vi.fn();
    const duration = 30 * 24 * 60 * 60 * 1000;
    stopWatching = watchSessionExpiration(jwt({ exp: (Date.now() + duration) / 1000 }), onExpire);
    vi.advanceTimersByTime(2 ** 31 - 1);
    expect(onExpire).not.toHaveBeenCalled();
    vi.advanceTimersByTime(duration - (2 ** 31 - 1));
    expect(onExpire).toHaveBeenCalledTimes(1);
  });
});

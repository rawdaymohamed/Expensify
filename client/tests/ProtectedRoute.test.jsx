import { act, render, screen } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import ProtectedRoute from "../src/components/ProtectedRoute.jsx";
import authReducer from "../src/features/auth/authSlice.js";

const renderProtectedPage = (token = null) => {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: { token, user: null } },
  });
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<ProtectedRoute><h1>Your dashboard</h1></ProtectedRoute>} />
          <Route path="/login" element={<h1>Sign in</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
};

describe("Protected routes", () => {
  it("shows the login page when there is no session", () => {
    renderProtectedPage();
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Your dashboard" })).not.toBeInTheDocument();
  });

  it("redirects from the dashboard when an idle session expires", () => {
    vi.useFakeTimers();
    vi.setSystemTime(100000);
    const token = `header.${btoa(JSON.stringify({ exp: 102 }))}.signature`;
    renderProtectedPage(token);
    expect(screen.getByRole("heading", { name: "Your dashboard" })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Your dashboard" })).not.toBeInTheDocument();
  });

  it("redirects immediately when a stored token is already expired", () => {
    const token = `header.${btoa(JSON.stringify({ exp: 1 }))}.signature`;
    renderProtectedPage(token);
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });
});

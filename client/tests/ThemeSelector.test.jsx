import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import ThemeProvider from "../src/components/ThemeProvider.jsx";
import ThemeSelector from "../src/components/ThemeSelector.jsx";
import { Toaster } from "../src/components/ui/sonner.jsx";
import { mockSystemTheme } from "./helpers/systemTheme.js";

let system;
beforeEach(() => { system = mockSystemTheme(); });
afterEach(() => { toast.dismiss(); });

const renderThemeControl = () => render(
  <ThemeProvider>
    <ThemeSelector />
    <Toaster />
  </ThemeProvider>,
);

const selectTheme = async (user, theme) => {
  await user.click(screen.getByRole("button", { name: "Color theme" }));
  await user.click(screen.getByRole("menuitemradio", { name: theme }));
};

describe("Color theme selection", () => {
  it("uses the system preference by default and follows subsequent changes", () => {
    renderThemeControl();
    expect(document.documentElement).toHaveClass("light");
    expect(screen.getByRole("button", { name: "Color theme" })).toHaveAttribute("title", "Color theme: System");
    act(() => system.setTheme("dark"));
    expect(document.documentElement).toHaveClass("dark");
    expect(document.documentElement).not.toHaveClass("light");
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });

  it.each(["Light", "Dark"])("applies and saves an explicit %s preference", async (label) => {
    const user = userEvent.setup();
    renderThemeControl();
    await selectTheme(user, label);
    expect(document.documentElement).toHaveClass(label.toLowerCase());
    expect(document.documentElement.style.colorScheme).toBe(label.toLowerCase());
    expect(localStorage.getItem("expensify-theme")).toBe(label.toLowerCase());
    await user.click(screen.getByRole("button", { name: "Color theme" }));
    expect(screen.getByRole("menuitemradio", { name: label })).toHaveAttribute("aria-checked", "true");
  });

  it("restores the saved preference after the app remounts", async () => {
    const user = userEvent.setup();
    const view = renderThemeControl();
    await selectTheme(user, "Dark");
    view.unmount();
    document.documentElement.classList.remove("dark");
    renderThemeControl();
    expect(document.documentElement).toHaveClass("dark");
    expect(screen.getByRole("button", { name: "Color theme" })).toHaveAttribute("title", "Color theme: Dark");
  });

  it("keeps an explicit choice when the system theme changes", async () => {
    const user = userEvent.setup();
    renderThemeControl();
    await selectTheme(user, "Light");
    act(() => system.setTheme("dark"));
    expect(document.documentElement).toHaveClass("light");
    expect(document.documentElement).not.toHaveClass("dark");
  });

  it("allows returning to automatic system mode", async () => {
    const user = userEvent.setup();
    renderThemeControl();
    await selectTheme(user, "Light");
    act(() => system.setTheme("dark"));
    await selectTheme(user, "System");
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("expensify-theme")).toBe("system");
    act(() => system.setTheme("light"));
    expect(document.documentElement).toHaveClass("light");
  });

  it("supports selecting a theme with the keyboard", async () => {
    const user = userEvent.setup();
    renderThemeControl();
    screen.getByRole("button", { name: "Color theme" }).focus();
    await user.keyboard("{Enter}{Home}{ArrowDown}{Enter}");
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("expensify-theme")).toBe("dark");
  });

  it("updates when the saved preference changes in another tab", () => {
    renderThemeControl();
    act(() => {
      localStorage.setItem("expensify-theme", "dark");
      window.dispatchEvent(new StorageEvent("storage", { key: "expensify-theme", newValue: "dark" }));
    });
    expect(document.documentElement).toHaveClass("dark");
  });

  it("still switches themes when browser storage cannot be used", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Storage blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Storage blocked"); });
    const user = userEvent.setup();
    renderThemeControl();
    await selectTheme(user, "Dark");
    expect(document.documentElement).toHaveClass("dark");
  });

  it("keeps notifications on the same resolved theme as the page", async () => {
    renderThemeControl();
    act(() => system.setTheme("dark"));
    act(() => { toast.success("Transaction saved"); });
    const message = await screen.findByText("Transaction saved");
    expect(message.closest("[data-sonner-toaster]")).toHaveAttribute("data-sonner-theme", "dark");
  });
});

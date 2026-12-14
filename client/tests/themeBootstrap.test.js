import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockSystemTheme } from "./helpers/systemTheme.js";

const html = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../index.html"), "utf8");
const script = html.match(/<script id="theme-init">([\s\S]*?)<\/script>/)[1];
const initializeTheme = () => new Function("window", "document", "localStorage", script)(window, document, localStorage);

beforeEach(() => { mockSystemTheme("dark"); });

describe("Theme before the first app render", () => {
  it.each(["light", "dark"])("applies saved %s mode before React starts", (theme) => {
    localStorage.setItem("expensify-theme", theme);
    initializeTheme();
    expect(document.documentElement).toHaveClass(theme);
    expect(document.documentElement.style.colorScheme).toBe(theme);
  });

  it("uses the system preference when there is no saved choice", () => {
    initializeTheme();
    expect(document.documentElement).toHaveClass("dark");
  });

  it("still follows the system preference when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Storage blocked"); });
    initializeTheme();
    expect(document.documentElement).toHaveClass("dark");
  });
});

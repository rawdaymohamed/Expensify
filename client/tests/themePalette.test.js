import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../src/index.css"), "utf8");
const variables = (selector) => Object.fromEntries(
  [...css.match(selector)[1].matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]),
);
const light = variables(/:root\s*\{([^}]+)\}/);
const palettes = { light, dark: { ...light, ...variables(/\.dark\s*\{([^}]+)\}/) } };

const luminance = (palette, token) => {
  const value = palette[token];
  const alias = value.match(/^var\((--[\w-]+)\)$/);
  if (alias) return luminance(palette, alias[1]);
  const rgb = value.slice(1).match(/../g).map((channel) => {
    const c = parseInt(channel, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
};

describe.each(["light", "dark"])("%s palette contrast", (theme) => {
  it.each([
    ["--foreground", "--background", 4.5],
    ["--card-foreground", "--card", 4.5],
    ["--popover-foreground", "--popover", 4.5],
    ["--muted-foreground", "--card", 4.5],
    ["--muted-foreground", "--muted", 4.5],
    ["--primary-foreground", "--primary", 4.5],
    ["--secondary-foreground", "--secondary", 4.5],
    ["--accent-foreground", "--accent", 4.5],
    ["--success", "--success-muted", 4.5],
    ["--destructive", "--destructive-muted", 4.5],
    ["--warning", "--card", 4.5],
    ["--ring", "--card", 3],
    ["--chart-1", "--card", 3],
  ])("keeps %s readable against %s", (foreground, background, minimum) => {
    const first = luminance(palettes[theme], foreground);
    const second = luminance(palettes[theme], background);
    const contrast = (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    expect(contrast).toBeGreaterThanOrEqual(minimum);
  });
});

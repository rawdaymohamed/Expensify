import { vi } from "vitest";

export const mockSystemTheme = (initialTheme = "light") => {
  const queries = new Map();
  let systemDark = initialTheme === "dark";

  const matchMedia = vi.fn((query) => {
    if (!queries.has(query)) {
      const listeners = new Set();
      queries.set(query, {
        media: query,
        matches: query === "(prefers-color-scheme: dark)" && systemDark,
        onchange: null,
        addListener: (listener) => listeners.add(listener),
        removeListener: (listener) => listeners.delete(listener),
        addEventListener: (_type, listener) => listeners.add(listener),
        removeEventListener: (_type, listener) => listeners.delete(listener),
        dispatchEvent(event) {
          for (const listener of listeners) listener(event);
          return true;
        },
      });
    }
    return queries.get(query);
  });
  vi.stubGlobal("matchMedia", matchMedia);

  return {
    setTheme(theme) {
      systemDark = theme === "dark";
      const media = matchMedia("(prefers-color-scheme: dark)");
      media.matches = systemDark;
      media.dispatchEvent({ matches: systemDark, media: media.media });
    },
  };
};

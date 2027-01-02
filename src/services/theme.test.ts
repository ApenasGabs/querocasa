import { describe, expect, it, vi } from "vitest";
import {
  applyThemePreference,
  getInitialTheme,
  parseThemePreference,
  resolveTheme,
  THEME_OPTIONS,
  THEME_STORAGE_KEY,
} from "./theme";

describe("theme resolution and persistence", () => {
  it("exposes exactly Claro, Escuro and Sistema options", () => {
    expect(THEME_OPTIONS.map((o) => o.value)).toEqual([
      "light",
      "dark",
      "system",
    ]);
  });

  it("parses valid preferences and normalizes legacy/unknown values to system", () => {
    expect(parseThemePreference("light")).toBe("light");
    expect(parseThemePreference("dark")).toBe("dark");
    expect(parseThemePreference("system")).toBe("system");
    expect(parseThemePreference(null)).toBe("system");
    expect(parseThemePreference(undefined)).toBe("system");
    expect(parseThemePreference("cupcake")).toBe("system");
  });

  it("resolves Claro, Escuro and Sistema against prefers-color-scheme", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("light", false)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("dark", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("system", true)).toBe("dark");
  });

  it("reads initial theme from storage and system preference", () => {
    const darkMatchMedia = () => ({ matches: true });
    const lightMatchMedia = () => ({ matches: false });

    expect(
      getInitialTheme({ getItem: () => "dark" }, lightMatchMedia)
    ).toEqual({ preference: "dark", resolved: "dark" });

    expect(
      getInitialTheme({ getItem: () => "light" }, darkMatchMedia)
    ).toEqual({ preference: "light", resolved: "light" });

    expect(
      getInitialTheme({ getItem: () => "system" }, darkMatchMedia)
    ).toEqual({ preference: "system", resolved: "dark" });

    expect(getInitialTheme({ getItem: () => null }, lightMatchMedia)).toEqual({
      preference: "system",
      resolved: "light",
    });
  });

  it("applies data-theme to html and persists preference in localStorage", () => {
    const setAttribute = vi.fn();
    const setItem = vi.fn();

    const resolvedSystemDark = applyThemePreference("system", {
      doc: {
        documentElement: { setAttribute } as unknown as HTMLElement,
      },
      storage: { setItem },
      matchMediaFn: () => ({ matches: true }),
    });

    expect(resolvedSystemDark).toBe("dark");
    expect(setAttribute).toHaveBeenCalledWith("data-theme", "dark");
    expect(setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, "system");

    const resolvedLight = applyThemePreference("light", {
      doc: {
        documentElement: { setAttribute } as unknown as HTMLElement,
      },
      storage: { setItem },
      matchMediaFn: () => ({ matches: true }),
    });

    expect(resolvedLight).toBe("light");
    expect(setAttribute).toHaveBeenCalledWith("data-theme", "light");
    expect(setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, "light");
  });
});

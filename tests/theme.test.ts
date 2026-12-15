import { afterEach, describe, expect, it, vi } from "vitest";
import { THEME_KEY, nextTheme, themeInitScript } from "@/lib/theme";

function runInit({ stored, storageThrows = false }: { stored?: string; storageThrows?: boolean }) {
  const root = { dataset: {} as Record<string, string> };
  vi.stubGlobal("document", { documentElement: root });
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => {
      if (storageThrows) throw new Error("blocked");
      return k === THEME_KEY ? stored ?? null : null;
    },
  });
  // The script is inlined into <head>, so run it exactly as the browser would.
  new Function(themeInitScript)();
  return root.dataset.theme;
}

afterEach(() => vi.unstubAllGlobals());

describe("theme", () => {
  it("nextTheme flips", () => {
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("light");
  });

  it("keeps the visitor's choice", () => {
    expect(runInit({ stored: "dark" })).toBe("dark");
    expect(runInit({ stored: "light" })).toBe("light");
  });

  it("is dark by default, with junk in storage, and when storage is blocked", () => {
    expect(runInit({})).toBe("dark");
    expect(runInit({ stored: "purple" })).toBe("dark");
    expect(runInit({ storageThrows: true })).toBe("dark");
  });
});

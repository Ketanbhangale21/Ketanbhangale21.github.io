import { afterEach, describe, expect, it, vi } from "vitest";
import { THEME_KEY, nextTheme, themeInitScript } from "@/lib/theme";

function runInit({ stored, systemDark, storageThrows = false }: { stored?: string; systemDark: boolean; storageThrows?: boolean }) {
  const root = { dataset: {} as Record<string, string> };
  vi.stubGlobal("document", { documentElement: root });
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => {
      if (storageThrows) throw new Error("blocked");
      return k === THEME_KEY ? stored ?? null : null;
    },
  });
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("dark") && systemDark }));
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

  it("stored choice wins over the system", () => {
    expect(runInit({ stored: "dark", systemDark: false })).toBe("dark");
    expect(runInit({ stored: "light", systemDark: true })).toBe("light");
  });

  it("falls back to the system setting", () => {
    expect(runInit({ systemDark: true })).toBe("dark");
    expect(runInit({ systemDark: false })).toBe("light");
  });

  it("ignores junk in storage", () => {
    expect(runInit({ stored: "purple", systemDark: true })).toBe("dark");
  });

  it("survives blocked storage", () => {
    expect(runInit({ systemDark: true, storageThrows: true })).toBe("dark");
  });
});

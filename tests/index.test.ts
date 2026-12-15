import { describe, expect, it } from "vitest";
import { run } from "@/components/Desk";
import index from "@/content/index.json";
import * as site from "@/content/site";
import { toPassages } from "@/lib/passages";
import { rrf } from "@/lib/rank";

describe("search index", () => {
  it("was built from the current copy (if not, run scripts/build-index.py)", () => {
    expect(index.passages.map(({ id, text, label, href }) => ({ id, text, label, href }))).toEqual(
      toPassages(site).map(({ id, text, label, href }) => ({ id, text, label, href })),
    );
    expect(index.questions.map((q) => q.text)).toEqual(site.searchQuestions);
  });

  it("only returns passages that exist, best first", () => {
    const ids = new Set(index.passages.map((p) => p.id));
    for (const q of index.questions) {
      for (const list of [q.bm25, q.dense]) {
        const scores = list.map(([, s]) => s as number);
        expect(list.length).toBeGreaterThan(0);
        expect(list.every(([id]) => ids.has(id as string))).toBe(true);
        expect(scores).toEqual([...scores].sort((a, b) => b - a));
      }
    }
  });
});

describe("rrf", () => {
  it("rewards agreement between lists, then breaks ties by id", () => {
    expect(rrf([["a", "b"], ["c", "b"]])).toEqual(["b", "a", "c"]);
  });
  it("keeps the order of a single list and accepts an empty one", () => {
    expect(rrf([["x", "y"], []])).toEqual(["x", "y"]);
  });
});

describe("terminal", () => {
  it("answers known commands and explains unknown ones", () => {
    expect(run("whoami")).toContain(site.profile.name);
    expect(run("stack vastuprad")).toContain("next-intl");
    expect(run("open nothing")).toContain("remedi-ecg");
    expect(run("open")).toContain("remedi-ecg");
    expect(run("sudo rm")).toContain("sudo: not found");
  });
});

describe("experiment", () => {
  it("matches the totals quoted in the copy", () => {
    expect(site.experiment.reduce((n, e) => n + e.queries, 0)).toBe(2020);
    for (const e of site.experiment) expect(e.hybrid - e.dense).toBeCloseTo(e.diff, 2);
  });
});

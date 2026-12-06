import { readFileSync } from "node:fs";
import { load } from "cheerio";
import { describe, expect, it } from "vitest";
import { caseStudies, earlierWork, education, experience, profile } from "@/content/site";

// Shared with the export test: wording that would announce a job search on a public page.
export const FORBIDDEN = /open to work|available for|looking for (a )?(new )?(role|job|opportunit)|hire me|#opentowork/i;
// Any phone-like run. The real number must never appear in this public repo, not even in a test.
export const PHONE = /\+?91[-\s]?\d{5}|\b\d{10}\b/;

const cvHtml = readFileSync(new URL("../src/content/cv.html", import.meta.url), "utf8");
const allContent = JSON.stringify({ profile, caseStudies, experience, education, earlierWork });

describe("case studies", () => {
  it("every case study has title, oneLiner, problem, ≥2 built items, ≥1 result, ≥3 stack items", () => {
    expect(caseStudies).toHaveLength(3);
    for (const c of caseStudies) {
      expect(c.title, c.slug).toBeTruthy();
      expect(c.oneLiner, c.slug).toBeTruthy();
      expect(c.problem, c.slug).toBeTruthy();
      expect(c.built.length, c.slug).toBeGreaterThanOrEqual(2);
      expect(c.results.length, c.slug).toBeGreaterThanOrEqual(1);
      expect(c.stack.length, c.slug).toBeGreaterThanOrEqual(3);
    }
  });

  it("slugs are unique and url-safe", () => {
    const slugs = caseStudies.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
    expect(slugs).toEqual(["logistics-ai-platform", "remedi-ecg", "vastuprad"]);
  });

  it("external links are https", () => {
    for (const c of caseStudies) if (c.link) expect(c.link.href).toMatch(/^https:\/\//);
  });
});

describe("experience matches the CV", () => {
  it("experience dates match the CV", () => {
    const text = load(cvHtml).text().replace(/\s+/g, " ");
    for (const range of ["Aug 2026 – Present", "Oct 2025 – Present", "Nov 2023 – Aug 2026"]) {
      expect(text).toContain(range);
    }
    expect(experience.map((r) => [r.org, r.start, r.end])).toEqual([
      ["Itomata", "Aug 2026", "Present"],
      ["ReMeDi", "Oct 2025", "Present"],
      ["Mphasis", "Nov 2023", "Aug 2026"],
    ]);
  });
});

describe("public-safety rules", () => {
  it("no forbidden wording", () => {
    expect(allContent).not.toMatch(FORBIDDEN);
  });

  it("no phone number", () => {
    for (const [name, text] of [["content", allContent], ["cv.html", cvHtml]] as const) {
      expect(text, name).not.toMatch(PHONE);
    }
  });
});

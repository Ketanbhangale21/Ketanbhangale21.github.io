import { readFileSync } from "node:fs";
import { load } from "cheerio";
import { describe, expect, it } from "vitest";
import { caseStudies, commonQuestions, earlierWork, education, experience, profile, skills } from "@/content/site";
import { FORBIDDEN, hasPhone } from "./patterns";

const cvHtml = readFileSync(new URL("../src/content/cv.html", import.meta.url), "utf8");
const allContent = JSON.stringify({ profile, caseStudies, experience, education, earlierWork, skills, commonQuestions });

describe("case studies", () => {
  it("every case study has title, oneLiner, problem, ≥2 built items, ≥1 result, ≥3 stack items", () => {
    expect(caseStudies).toHaveLength(4);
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
    expect(slugs).toEqual(["logistics-ai-platform", "hybrid-vs-vector-retrieval", "remedi-ecg", "vastuprad"]);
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

describe("claims match the CV", () => {
  it("the Inbox metric keeps the CV's qualifiers (150+ s, ~12 s)", () => {
    const text = load(cvHtml).text();
    for (const q of ["150+ s", "~12 s"]) {
      expect(text).toContain(q);
      expect(caseStudies[0].results[0].value).toContain(q);
    }
  });
});

describe("public-safety rules", () => {
  it("no forbidden wording", () => {
    expect(allContent).not.toMatch(FORBIDDEN);
  });

  it("no phone number", () => {
    for (const [name, text] of [["content", allContent], ["cv.html", cvHtml]] as const) {
      expect(hasPhone(text), name).toBe(false);
    }
  });
});

describe("guards", () => {
  it("phone check catches common Indian formats", () => {
    // Well-known dummy number, not a real one.
    for (const s of ["9876543210", "98765 43210", "98765-43210", "+91 98765 43210", "(+91) 98765-43210", "+91-9876543210"]) {
      expect(hasPhone(s), s).toBe(true);
    }
    for (const s of ["Aug 2026 – Present", "2017 – 2020", "150+ s → ~12 s", "300+ attendees"]) expect(hasPhone(s), s).toBe(false);
  });
});

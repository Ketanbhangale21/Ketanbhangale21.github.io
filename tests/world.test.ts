import { describe, expect, it } from "vitest";
import { caseStudies, commonQuestions, skills } from "@/content/site";
import { SCENES, layout } from "@/lib/world";

describe("3D scene", () => {
  it("gives every scene a finite place for every point, the same on each run", () => {
    const pixels: [number, number, number][] = [[0, 0.1, 0.8], [0.1, -0.2, 0]];
    for (const scene of SCENES) {
      for (const solid of [false, true]) {
        const a = layout(scene, 200, solid, pixels);
        expect(a).toHaveLength(800);
        expect(a.every(Number.isFinite), scene).toBe(true);
        expect(layout(scene, 200, solid, pixels)).toEqual(a);
      }
    }
  });

  it("marks orbiting points by a negative brightness and face points by a positive one", () => {
    const w = (data: Float32Array) => [...data].filter((_, i) => i % 4 === 3);
    expect(w(layout("portrait", 100, false, [[0, 0, 0]])).filter((v) => v > 0)).toHaveLength(70);
    expect(w(layout("portrait", 100, true, [[0, 0, 0]])).every((v) => v < 0)).toBe(true);
  });
});

describe("skills and questions", () => {
  it("only point at projects that exist, and every project appears", () => {
    const slugs = caseStudies.map((c) => c.slug);
    for (const s of [...skills.flatMap((x) => x.slugs), ...commonQuestions.map((x) => x.slug)]) expect(slugs).toContain(s);
    for (const s of slugs) {
      expect(skills.some((x) => x.slugs.includes(s)), s).toBe(true);
      expect(commonQuestions.some((x) => x.slug === s), s).toBe(true);
    }
  });
});

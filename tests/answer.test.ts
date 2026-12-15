import { describe, expect, it } from "vitest";
import { caseStudies, commonQuestions, profile } from "@/content/site";
import { answer } from "@/lib/answer";

describe("the guide's answers", () => {
  it.each([
    ["Does it work offline?", "ReMeDi ECG"],
    ["have you used LangGraph", "Logistics AI"],
    ["is hybrid better than vector search", "Retrieval experiment"],
    ["which languages does the vastu site support", "Vastuprad"],
    ["where did you study?", "Education"],
    ["Where do you live", "About"],
    ["what is your current job", "Experience"],
    ["how can I contact you", "Write to me"],
    ["Who is Ketan?", "About"],
    ["payments", "ReMeDi ECG"],
    ["insurance app", "Walaa Digital Insurance app"],
  ])("finds the right place for: %s", (question, label) => {
    expect(answer(question).found[0]?.label).toBe(label);
  });

  it("offers the project next to the summary", () => {
    expect(answer("can you build AI agents").found.map((f) => f.label)).toContain("Logistics AI");
  });

  it("answers each common question with its own answer", () => {
    for (const c of commonQuestions) expect(answer(c.q).found[0].text).toBe(c.a);
  });

  it("says what it does not know instead of guessing", () => {
    expect(answer("Do you know Kubernetes?")).toEqual({ found: [], unknown: ["kubernetes"] });
    expect(answer("React and Kubernetes").unknown).toEqual(["kubernetes"]);
    for (const q of ["", "???", "what do you do", "<script>alert(1)</script>"]) expect(() => answer(q)).not.toThrow();
  });

  it("only repeats text that is on the site", () => {
    const site = JSON.stringify([caseStudies, commonQuestions, profile]);
    for (const f of answer("production retrieval evaluation").found) expect(site).toContain(JSON.stringify(f.text).slice(1, -1).replace(/^.*?: /, ""));
  });
});

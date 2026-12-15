import { caseStudies, commonQuestions, earlierWork, education, experience, profile } from "@/content/site";
import { toPassages } from "@/lib/passages";

export type Found = { text: string; label: string; href: string };
export type Answer = { found: Found[]; unknown: string[] };

// "also" holds words a visitor may use that the text itself does not.
type Doc = Found & { also?: string };

const ALSO: [RegExp, string][] = [
  [/React Native/, "mobile phone android ios app"],
  [/Razorpay/, "payment payments billing"],
  [/agentic|LangGraph/i, "agent agents"],
  [/teammates/, "team colleagues alone collaborate"],
  [/Langfuse/, "reduce monitor monitoring observability"],
];
const short = new Map(caseStudies.map((c) => [c.slug, c.short]));
const docs: Doc[] = [
  ...commonQuestions.map((c) => ({ text: c.a, label: short.get(c.slug)!, href: `/work/${c.slug}/`, also: c.q })),
  ...toPassages({ caseStudies, experience: [], earlierWork, profile }).map(({ id, text, label, href }) => ({
    text, label, href, also: `${label} ${id.startsWith("about") ? "who about summary background years" : ""} ${text.startsWith("Stack:") ? "tech technology technologies tools framework" : ""}`,
  })),
  { text: experience.map((r) => `${r.title} at ${r.org}, ${r.start} – ${r.end}`).join(". ") + ".", label: "Experience", href: "/#experience", also: "job jobs role roles career company companies employer history currently" },
  { text: education.map((e) => `${e.degree}, ${e.school}, ${e.period}`).join(". ") + ".", label: "Education", href: "/#experience", also: "education study studied degree college university school graduate qualification" },
  { text: `${profile.title}, based in ${profile.location}.`, label: "About", href: "/", also: "where live lives location city country" },
  { text: `The best way to reach Ketan is by email: ${profile.links.email}.`, label: "Write to me", href: "/#contact", also: "contact email mail message reach linkedin github talk" },
];

const COMMON = new Set(
  "a about all am an and any anything are as at be been between by can could did do does doing done for from give had has have he her him his how i if in into is it its just kind know ketan ketans like made make many me much my of on one or our out please really say she should so some tell than that the their them then there these they thing things this to up us use used uses using was way we were what whats when which while who why will with without work worked working works would you your yours".split(" "),
);
const words = (text: string) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
// Cuts endings so that "evaluate", "evaluated" and "evaluation" count as one word.
const stem = (w: string) => (w.length > 3 ? w.replace(/(ations?|ates?|ings?|ed|es|s|e)$/, "").replace(/y$/, "i") : w);
const terms = (text: string) => words(text).filter((w) => !COMMON.has(w)).map(stem);

const bags = docs.map((d) => terms([d.text, d.also, ...ALSO.filter(([r]) => r.test(d.text)).map(([, more]) => more)].join(" ")));
const average = bags.reduce((n, b) => n + b.length, 0) / bags.length;
const seenIn = new Map<string, number>();
for (const bag of bags) for (const t of new Set(bag)) seenIn.set(t, (seenIn.get(t) ?? 0) + 1);

/**
 * Finds the passages of this site that answer a question, with the same keyword ranking (BM25) as the retrieval experiment.
 * It only ever returns the site's own words, and names the words the site never mentions.
 */
export function answer(question: string): Answer {
  const asked = [...new Set(words(question).filter((w) => !COMMON.has(w)))];
  // "What do you do?" has no word to search for: it is a question about Ketan.
  if (!asked.length && words(question).length) return { found: [{ text: profile.intro, label: "About", href: "/" }], unknown: [] };
  const unknown = asked.filter((w) => !seenIn.has(stem(w)));
  const wanted = [...new Set(asked.map(stem))].filter((t) => seenIn.has(t));
  const ranked = docs
    .map((doc, i) => {
      let score = 0;
      for (const t of wanted) {
        const n = bags[i].filter((b) => b === t).length;
        const rare = Math.log(1 + (docs.length - seenIn.get(t)! + 0.5) / (seenIn.get(t)! + 0.5));
        score += (rare * n * 2.2) / (n + 1.2 * (0.25 + (0.75 * bags[i].length) / average));
      }
      return { doc, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
  const best = ranked[0]?.score ?? 0;
  return { found: ranked.filter((r) => r.score > best * 0.45).slice(0, 3).map(({ doc: { text, label, href } }) => ({ text, label, href })), unknown };
}

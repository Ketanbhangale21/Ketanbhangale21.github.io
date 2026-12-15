import type { CaseStudy, Role } from "@/content/site";

export type Passage = { id: string; group: string; label: string; text: string; href: string };

type Content = { caseStudies: CaseStudy[]; experience: Role[]; earlierWork: { title: string; line: string }[]; profile: { intro: string } };

// The site's own copy, cut into the passages that "Search this page" retrieves from.
export function toPassages({ caseStudies, experience, earlierWork, profile }: Content): Passage[] {
  const cases = caseStudies.flatMap((c) =>
    [c.oneLiner, c.problem, ...c.built, ...c.results.map((r) => (r.value ? `${r.value}: ${r.label}` : r.label)), `Stack: ${c.stack.join(", ")}`].map((text, i) => ({
      id: `${c.slug}-${i}`,
      group: c.slug,
      label: c.short,
      text,
      href: `/work/${c.slug}/`,
    })),
  );
  return [
    ...cases,
    ...earlierWork.map((e, i) => ({ id: `earlier-${i}`, group: "earlier", label: e.title, text: `${e.title}. ${e.line}`, href: "/#earlier" })),
    ...experience.map((r, i) => ({ id: `experience-${i}`, group: "about", label: "Experience", text: `${r.title} at ${r.org}, ${r.start} – ${r.end}`, href: "/#experience" })),
    { id: "about-0", group: "about", label: "About", text: profile.intro, href: "/" },
  ];
}

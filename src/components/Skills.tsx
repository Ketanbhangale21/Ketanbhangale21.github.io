"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { caseStudies, skills } from "@/content/site";
import { chooseWork, currentWork, firstWork, onWorkChange } from "@/lib/work";

/** Pick a skill to see the projects that used it, or a project to see its skills (which also sets the theme). */
export function Skills() {
  const work = useSyncExternalStore(onWorkChange, currentWork, firstWork);
  const [skill, setSkill] = useState<number | null>(null);
  const lit = skill === null ? [work] : skills[skill].slugs;
  return (
    <div className="skills">
      <div className="skill-list" role="group" aria-label="Skills">
        {skills.map((s, i) => (
          <button key={s.name} type="button" aria-pressed={i === skill} className={skill === null && s.slugs.includes(work) ? "used" : ""} onClick={() => setSkill(i === skill ? null : i)}>
            {s.name}
          </button>
        ))}
      </div>
      <ul className="proof">
        {caseStudies.map((c) => (
          <li key={c.slug} className={lit.includes(c.slug) ? "lit" : ""}>
            <button type="button" aria-pressed={skill === null && c.slug === work} onClick={() => { setSkill(null); chooseWork(c.slug); }}>
              <b>{c.short}</b>
              <span>{c.kind}</span>
            </button>
            <Link href={`/work/${c.slug}/`} aria-label={`Read the case study: ${c.title}`}>Case study</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

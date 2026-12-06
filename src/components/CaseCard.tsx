import Link from "next/link";
import type { CaseStudy } from "@/content/site";
import { Metric } from "./Metric";

export function CaseCard({ c }: { c: CaseStudy }) {
  const lead = c.results.find((r) => r.value);
  return (
    <article className="card">
      <div>
        <p className="eyebrow">
          {c.org} · {c.period}
        </p>
        <h3>
          <Link href={`/work/${c.slug}/`} className="stretched">
            {c.title}
          </Link>
        </h3>
        <p className="muted">{c.oneLiner}</p>
      </div>
      <div className="card-side">
        {lead && <Metric value={lead.value!} label={lead.label} />}
        <ul className="chips" aria-label="Stack">
          {c.stack.slice(0, 6).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>
    </article>
  );
}

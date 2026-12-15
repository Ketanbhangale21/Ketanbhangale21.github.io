import Link from "next/link";
import type { CaseStudy } from "@/content/site";
import { CaseVisual } from "./CaseVisual";

export function CaseCard({ c }: { c: CaseStudy }) {
  return (
    <article className="panel">
      <div className="panel-text">
        <h3>
          <Link href={`/work/${c.slug}/`}>{c.title}</Link>
        </h3>
        <p>{c.oneLiner}</p>
        <p className="quiet">
          {c.org}, {c.period}
        </p>
        <p className="quiet">{c.stack.slice(0, 6).join(", ")}</p>
        <Link href={`/work/${c.slug}/`} className="button" aria-label={`Read the case study: ${c.title}`}>
          Read the case study
        </Link>
      </div>
      <CaseVisual slug={c.slug} />
    </article>
  );
}

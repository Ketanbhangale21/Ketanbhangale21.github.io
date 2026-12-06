import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Metric } from "@/components/Metric";
import { caseStudies } from "@/content/site";

export const dynamicParams = false;
export const generateStaticParams = () => caseStudies.map((c) => ({ slug: c.slug }));

const find = (slug: string) => caseStudies.find((c) => c.slug === slug);

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const c = find((await params).slug);
  return c ? { title: c.title, description: c.oneLiner } : {};
}

export default async function CaseStudyPage({ params }: PageProps<"/work/[slug]">) {
  const c = find((await params).slug);
  if (!c) notFound();
  const metrics = c.results.filter((r) => r.value);
  const lines = c.results.filter((r) => !r.value);
  return (
    <article className="case">
      <Link href="/#work" className="back">
        ← All work
      </Link>
      <p className="eyebrow">
        {c.org} · {c.period}
      </p>
      <h1>{c.title}</h1>
      <p className="lede">{c.oneLiner}</p>

      <h2>The problem</h2>
      <p>{c.problem}</p>

      <h2>What I built</h2>
      <ul className="built">
        {c.built.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>

      <h2>Results</h2>
      {metrics.length > 0 && (
        <div className="metrics">
          {metrics.map((m) => (
            <Metric key={m.label} value={m.value!} label={m.label} />
          ))}
        </div>
      )}
      {lines.length > 0 && (
        <ul className="built">
          {lines.map((l) => (
            <li key={l.label}>{l.label}</li>
          ))}
        </ul>
      )}

      <h2>Stack</h2>
      <ul className="chips" aria-label="Stack">
        {c.stack.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>

      {c.link && (
        <p>
          <a href={c.link.href} className="ext">
            {c.link.label} ↗
          </a>
        </p>
      )}
    </article>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { CaseVisual } from "@/components/CaseVisual";
import { Metric } from "@/components/Metric";
import { World } from "@/components/World";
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
    <article className={`case ${c.slug}`} data-scene="tunnel" data-guide="case">
      <World />
      <header>
        <Link href="/#work" className="back">
          ← All work
        </Link>
        <h1>{c.title}</h1>
        <p className="lede">{c.oneLiner}</p>
        <p className="quiet">
          {c.org}, {c.period}
        </p>
      </header>
      <div className="panel solo">
        <CaseVisual slug={c.slug} />
      </div>

      <div className="story">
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
        <p>{c.stack.join(", ")}</p>

        {c.link && (
          <p>
            <a href={c.link.href} className="button">
              {/* A long address may break after a slash. */}
              {c.link.label.split(/(?<=\/)/).map((part) => <Fragment key={part}>{part}<wbr /></Fragment>)} ↗
            </a>
          </p>
        )}
      </div>
    </article>
  );
}

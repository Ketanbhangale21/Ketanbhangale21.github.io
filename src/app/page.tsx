import { CaseCard } from "@/components/CaseCard";
import { Timeline } from "@/components/Timeline";
import { caseStudies, earlierWork, education, experience, profile } from "@/content/site";

export default function Home() {
  return (
    <>
      <section className="hero">
        <h1>{profile.headline}</h1>
        <p className="role">
          {profile.title} · {profile.location}
        </p>
        <p className="muted lede">{profile.intro}</p>
      </section>

      <section id="work" aria-labelledby="work-h">
        <h2 id="work-h">Selected work</h2>
        <div className="cards">
          {caseStudies.map((c) => (
            <CaseCard key={c.slug} c={c} />
          ))}
        </div>
      </section>

      <section id="experience" aria-labelledby="exp-h">
        <h2 id="exp-h">Experience</h2>
        <Timeline roles={experience} education={education} />
      </section>

      <section id="earlier" aria-labelledby="earlier-h">
        <h2 id="earlier-h">Earlier work</h2>
        <ul className="earlier">
          {earlierWork.map((e) => (
            <li key={e.title}>
              <h3>{e.title}</h3>
              <p className="muted">{e.line}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

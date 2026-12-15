import Image from "next/image";
import Link from "next/link";
import { Desk } from "@/components/Desk";
import { Search } from "@/components/Search";
import { Skills } from "@/components/Skills";
import { Timeline } from "@/components/Timeline";
import { Title } from "@/components/Title";
import { Work } from "@/components/Work";
import { World } from "@/components/World";
import { caseStudies, commonQuestions, education, experience, numbers, profile } from "@/content/site";

const short = new Map(caseStudies.map((c) => [c.slug, c.short]));

export default function Home() {
  return (
    <>
      <World />
      <section className="hero" data-scene="portrait" data-guide="top">
        <div className="pin">
          <div className="stage">
            <div className="portrait-slot" data-slot>
              <Image data-portrait src="/img/ketan-bhangale.webp" width={680} height={700} alt={`Portrait of ${profile.name}`} preload />
            </div>
            <h1 aria-label={profile.name}>
              {profile.name.split(" ").map((word) => (
                <span key={word} aria-hidden="true"><span>{word}</span></span>
              ))}
            </h1>
          </div>
          <div className="hero-foot">
            <p className="headline">{profile.headline}</p>
            <div>
              <p>{profile.title}, {profile.location}</p>
              <a href="#work" className="button">See the work</a>
            </div>
          </div>
        </div>
      </section>

      <section className="numbers" aria-label="In numbers" data-scene="sea" data-guide="numbers">
        <dl>
          {numbers.map((n) => (
            <div key={n.label} className="rise">
              <dt>{n.label}</dt>
              <dd>{n.value}</dd>
            </div>
          ))}
        </dl>
        <p className="rise">{profile.intro}</p>
      </section>

      <section id="search" aria-labelledby="search-h" data-scene="map" data-guide="search">
        <div className="opening">
          <Title id="search-h">Search this page</Title>
          <p className="rise">
            Every passage on this site is embedded and searched two ways, with the same model and settings as my open-source retrieval experiment. Pick a question and see what each method finds.
          </p>
        </div>
        <Search />
      </section>

      <section id="work" aria-labelledby="work-h" data-scene="tunnel" data-guide="work">
        <Title id="work-h">Selected work</Title>
        <Work />
      </section>

      <section id="earlier" aria-labelledby="earlier-h" data-scene="floor" data-guide="earlier">
        <div className="opening">
          <Title id="earlier-h">Earlier work</Title>
          <p className="rise">Three earlier apps and a working terminal, left open on the desk.</p>
        </div>
        <Desk />
      </section>

      <section id="experience" aria-labelledby="exp-h" data-scene="strands" data-guide="experience">
        <Title id="exp-h">Experience</Title>
        <Timeline roles={experience} education={education} />
      </section>

      <section id="skills" aria-labelledby="skills-h" data-scene="tunnel" data-guide="skills">
        <div className="opening">
          <Title id="skills-h">Skills, in use</Title>
          <p className="rise">Pick a skill to see where I used it, or a project to see what went into it.</p>
        </div>
        <Skills />
      </section>

      <section id="questions" aria-labelledby="questions-h" data-scene="sea" data-guide="questions">
        <Title id="questions-h">Common questions</Title>
        <div className="answers">
          {commonQuestions.map((c, i) => (
            <details key={c.q} name="questions" className="rise" open={i === 0}>
              <summary>{c.q}</summary>
              <div>
                <p>{c.a}</p>
                <Link href={`/work/${c.slug}/`}>{short.get(c.slug)}</Link>
              </div>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

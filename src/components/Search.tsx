"use client";

import Link from "next/link";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useSyncExternalStore } from "react";
import index from "@/content/index.json";
import { rrf } from "@/lib/rank";
import { ask, onAsk, world } from "@/lib/world";

const SHOWN = 4;
const passages = new Map(index.passages.map((p) => [p.id, p]));
const ids = (run: (string | number)[][]) => run.map(([id]) => id as string);

function Results({ name, method, list, ranks }: { name: string; method: string; list: string[]; ranks?: { keyword: string[]; vector: string[] } }) {
  return (
    <div className={`results ${method}`}>
      <h3>{name}</h3>
      <ol>
        {list.slice(0, SHOWN).map((id, i) => {
          const p = passages.get(id)!;
          const k = ranks ? ranks.keyword.indexOf(id) : -1;
          const v = ranks ? ranks.vector.indexOf(id) : -1;
          return (
            <li key={id} style={{ animationDelay: `${(ranks ? 500 : 250) + i * 90}ms` }}>
              <Link href={p.href}>{p.label}</Link>
              <p>{p.text}</p>
              {ranks && (
                <p className="from">
                  {k >= 0 && <span className="k">Keyword #{k + 1}</span>}
                  {v >= 0 && <span className="v">Vector #{v + 1}</span>}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The empty area the 3D map is drawn behind: dragging here turns it. */
function MapHandle() {
  const from = useRef<{ x: number; y: number } | null>(null);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    from.current = { x: e.clientX, y: e.clientY };
    Object.assign(world, { dragging: true, spin: 0, turnTo: null });
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!from.current) return;
    const turn = (e.clientX - from.current.x) * 0.006;
    world.yaw += turn;
    world.spin = turn / 16;
    world.pitch = Math.max(-1.2, Math.min(1.2, world.pitch + (e.clientY - from.current.y) * 0.006));
    from.current = { x: e.clientX, y: e.clientY };
    world.wake();
  };
  const up = () => {
    from.current = null;
    world.dragging = false;
  };
  const key = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -0.2, ArrowRight: 0.2 }[e.key];
    if (!step) return;
    e.preventDefault();
    world.turnTo = (world.turnTo ?? world.yaw) + step;
    world.wake();
  };
  return (
    <div
      className="map"
      data-slot
      tabIndex={0}
      role="img"
      aria-label="3D map of this site's text. Beams join the chosen question to the passages each search method found, which are listed below. Left and right arrow keys turn it."
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    />
  );
}

export function Search() {
  const q = useSyncExternalStore(onAsk, () => world.question, () => 2);
  const area = useRef<HTMLDivElement>(null);
  // The first question is asked when the map comes into view, so its beams are seen growing.
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      ask(world.question);
      seen.disconnect();
    }, { threshold: 0.35 });
    seen.observe(area.current!);
    return () => seen.disconnect();
  }, []);
  const keyword = ids(index.questions[q].bm25);
  const vector = ids(index.questions[q].dense);
  return (
    <div className="search" ref={area}>
      <div className="questions" role="group" aria-label="Questions to search for">
        {index.questions.map((question, i) => (
          <button key={question.text} type="button" aria-pressed={i === q} onClick={() => ask(i)}>
            {question.text}
          </button>
        ))}
      </div>
      <MapHandle />
      <div className="lists" key={q} aria-live="polite">
        <Results name="Keyword search" method="k" list={keyword} />
        <Results name="Vector search" method="v" list={vector} />
        <Results name="Merged" method="m" list={rrf([keyword, vector])} ranks={{ keyword, vector }} />
      </div>
    </div>
  );
}

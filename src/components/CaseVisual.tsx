"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { experiment } from "@/content/site";

// 150 s and 12 s at 20x speed; the CSS animation uses the same numbers.
function LoadRace() {
  const [run, setRun] = useState(0);
  const figure = useRef<HTMLElement>(null);
  // The race waits until it is on screen; otherwise it is over before anyone scrolls to it.
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => figure.current?.classList.toggle("wait", !e.isIntersecting), { threshold: 0.5 });
    seen.observe(figure.current!);
    return () => seen.disconnect();
  }, []);
  return (
    <figure className="race" ref={figure}>
      <div key={run} className="lanes">
        <div className="lane before">
          <p>Before <b>150+ s</b></p>
          <div className="track"><i /></div>
        </div>
        <div className="lane after">
          <p>After <b>~12 s</b></p>
          <div className="track"><i /></div>
        </div>
      </div>
      <figcaption>Inbox load for desk users, drawn to scale at 20× speed</figcaption>
      <button type="button" className="control" onClick={() => setRun(run + 1)}>Load the inbox again</button>
    </figure>
  );
}

const LOW = -0.07;
const HIGH = 0.04;
const at = (v: number) => `${(((v - LOW) / (HIGH - LOW)) * 100).toFixed(1)}%`;
const signed = (v: number) => `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(3)}`;
const methods = [["Keyword (BM25)", "bm25"], ["Vector", "dense"], ["Hybrid", "hybrid"]] as const;

function Intervals() {
  const [n, setN] = useState(1);
  const e = experiment[n];
  return (
    <figure className="intervals">
      <div className="choices" role="group" aria-label="Benchmark">
        {experiment.map((x, i) => (
          <button key={x.dataset} type="button" className="control" aria-pressed={i === n} onClick={() => setN(i)}>{x.about}</button>
        ))}
      </div>
      <dl className="scores">
        {methods.map(([name, key]) => (
          <div key={key} className={key}>
            <dt>{name}</dt>
            <dd>
              {/* Bars run from 0 to 0.8 nDCG@10. */}
              <span className="track" aria-hidden="true"><i style={{ transform: `scaleX(${(e[key] / 0.8).toFixed(2)})` }} /></span>
              {e[key].toFixed(3)}
            </dd>
          </div>
        ))}
      </dl>
      <p>
        <b>{e.dataset}</b> {signed(e.diff)}, {e.verdict}
      </p>
      <div className="axis" aria-hidden="true">
        <i className="zero" style={{ left: at(0) }} />
        <i className="span" style={{ left: at(e.low), width: `calc(${at(e.high)} - ${at(e.low)})` }} />
        <i className="mid" style={{ left: at(e.diff) }} />
      </div>
      <figcaption>nDCG@10 over {e.queries.toLocaleString("en")} queries. Below: hybrid minus vector with its 95% interval. The upright mark is zero; left of it, hybrid did worse.</figcaption>
    </figure>
  );
}

const BEAT = "h38 q8 -14 16 0 h12 l5 8 l9 -70 l10 92 l7 -30 h14 q13 -26 26 0 h35";
const QUEUE = 12;
function Ecg() {
  const [online, setOnline] = useState(true);
  const [waiting, setWaiting] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setWaiting((w) => (online ? Math.max(0, w - 1) : Math.min(QUEUE, w + 1))), online ? 130 : 700);
    return () => clearInterval(t);
  }, [online]);
  const status = online ? (waiting ? "Back online, syncing" : "Online") : "Offline, still capturing";
  return (
    <figure className={`ecg ${online ? "" : "cut"}`}>
      <div className="trace" aria-hidden="true">
        <svg viewBox="0 0 1440 140" preserveAspectRatio="none">
          <path d={`M0 90 ${Array(8).fill(BEAT).join(" ")}`} />
        </svg>
      </div>
      <p className="link"><b role="status">{status}</b> <span>{waiting} waiting</span></p>
      <div className="queue" aria-hidden="true">{Array.from({ length: QUEUE }, (_, i) => <i key={i} className={i < waiting ? "full" : ""} />)}</div>
      <button type="button" className="control" onClick={() => setOnline(!online)}>{online ? "Cut the network" : "Reconnect"}</button>
      <figcaption>An illustration of offline capture, not a patient&rsquo;s reading</figcaption>
    </figure>
  );
}

const languages = [
  { code: "en", name: "English" },
  { code: "hi", name: "हिन्दी" },
  { code: "mr", name: "मराठी" },
];
function Trilingual() {
  const [lang, setLang] = useState("en");
  return (
    <figure className="site">
      <div className="shots">
        {languages.map((l) => (
          <Image key={l.code} className={l.code === lang ? "on" : ""} src={`/img/vastuprad-${l.code}.webp`} width={1120} height={673} alt={l.code === lang ? `The Vastuprad home page in ${l.name}` : ""} />
        ))}
      </div>
      <div className="choices" role="group" aria-label="Site language">
        {languages.map((l) => (
          <button key={l.code} type="button" className="control" lang={l.code} aria-pressed={l.code === lang} onClick={() => setLang(l.code)}>{l.name}</button>
        ))}
      </div>
    </figure>
  );
}

const visuals: Record<string, () => React.ReactNode> = {
  "logistics-ai-platform": LoadRace,
  "hybrid-vs-vector-retrieval": Intervals,
  "remedi-ecg": Ecg,
  vastuprad: Trilingual,
};

export function CaseVisual({ slug }: { slug: string }) {
  const Visual = visuals[slug];
  return Visual ? <Visual /> : null;
}

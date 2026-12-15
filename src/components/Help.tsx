"use client";

import Link from "next/link";
import { type FormEvent, type MouseEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { caseStudies, commonQuestions, profile } from "@/content/site";
import { type Answer, answer } from "@/lib/answer";
import { done, onTried, tried, tries } from "@/lib/tries";

type View = { name: "home" | "brief" | "tries" } | ({ name: "answer"; question: string } & Answer);
type Props = { project?: string; prefer: string; onClose: () => void; onAnswer: () => void; onTour: () => void; onHide: () => void };

/** What the guide can help with. Everything is answered on the page itself: no question leaves the browser. */
export function Help({ project, prefer, onClose, onAnswer, onTour, onHide }: Props) {
  const [view, setView] = useState<View>({ name: "home" });
  const [copied, setCopied] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const count = useSyncExternalStore(onTried, tried, () => 0);

  useEffect(() => {
    // On a phone this would bring up the keyboard over the panel.
    if (matchMedia("(min-width: 701px)").matches) field.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [onClose]);
  useEffect(() => { scroll.current?.scrollTo(0, 0); }, [view]);

  const ask = (question: string) => {
    setView({ name: "answer", question, ...answer(question) });
    onAnswer();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const question = field.current!.value.trim();
    if (!question) return;
    ask(question);
    field.current!.value = "";
    if (matchMedia("(max-width: 700px)").matches) field.current!.blur();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.links.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      location.assign(`mailto:${profile.links.email}`);
    }
  };

  // Closes the panel. A target on this very page is scrolled to here, because the router can drop the scroll while the panel goes away.
  const leave = (e: MouseEvent<HTMLAnchorElement>) => {
    const { pathname, hash } = new URL(e.currentTarget.href);
    const target = pathname === location.pathname && hash ? document.getElementById(hash.slice(1)) : null;
    if (target) e.preventDefault();
    onClose();
    target?.scrollIntoView();
  };

  // Questions about the project on screen come first.
  const suggested = [...commonQuestions].sort((a, b) => Number(b.slug === prefer) - Number(a.slug === prefer)).slice(0, 3);
  const c = caseStudies.find((x) => x.slug === project);
  const title = { home: "How can I help?", answer: "From this site", brief: c ? c.short : "The short version", tries: "Things to try" }[view.name];

  return (
    <div className="help" role="dialog" aria-label="Guide">
      <header>
        <h2>{title}</h2>
        <button type="button" className="close" aria-label="Close" onClick={onClose}>×</button>
      </header>
      <form onSubmit={submit}>
        <input ref={field} name="question" maxLength={200} autoComplete="off" enterKeyHint="search" aria-label="Ask about Ketan's work" placeholder="Ask about Ketan's work" />
        <button type="submit">Ask</button>
      </form>
      <div className="help-body" ref={scroll} aria-live="polite">
        {view.name === "home" && (
          <>
            <ul className="ask-me">
              {suggested.map((s) => <li key={s.q}><button type="button" onClick={() => ask(s.q)}>{s.q}</button></li>)}
            </ul>
            <div className="more">
              <button type="button" onClick={onTour}>Show me around</button>
              <button type="button" onClick={() => setView({ name: "brief" })}>{c ? "Sum up this project" : "The short version"}</button>
              <button type="button" onClick={() => setView({ name: "tries" })}>Things to try, {count}/{tries.length}</button>
              <a href={profile.links.cv} target="_blank">Open the CV</a>
              <button type="button" onClick={copy}>{copied ? "Copied" : "Copy the email"}</button>
              <Link href="/#contact" onClick={leave}>Write to Ketan</Link>
            </div>
            <button type="button" className="plain" onClick={onHide}>Hide the guide</button>
          </>
        )}

        {view.name === "answer" && (
          <>
            <p className="note">You asked: {view.question}</p>
            {view.unknown.length > 0 && <p>I can&apos;t find {view.unknown.map((w) => `“${w}”`).join(" or ")} on this site{view.found.length > 0 ? ". The closest I have:" : ", so I won't guess. Ketan can tell you."}</p>}
            {view.unknown.length === 0 && view.found.length === 0 && <p>I didn&apos;t catch that. Try a tool, a project or a topic.</p>}
            {view.found.length > 0 && (
              <ul className="found">
                {view.found.map((f) => (
                  <li key={f.text}>
                    <p>{f.text}</p>
                    <Link href={f.href} onClick={leave}>{f.label}</Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="more">
              <button type="button" onClick={() => setView({ name: "home" })}>Back</button>
              <a href={`mailto:${profile.links.email}?subject=${encodeURIComponent("A question from your site")}&body=${encodeURIComponent(view.question)}`}>Ask Ketan by email</a>
            </div>
          </>
        )}

        {view.name === "brief" && (
          <>
            <p>{c ? c.oneLiner : `${profile.title}, ${profile.location}. ${profile.headline}`}</p>
            <ul className="brief">
              {c
                ? c.results.map((r) => <li key={r.label}>{r.value && <b>{r.value}</b>}{r.label}</li>)
                : caseStudies.map((x) => <li key={x.slug}><b>{x.results[0].value}</b>{x.results[0].label}<Link href={`/work/${x.slug}/`} onClick={leave}>{x.short}</Link></li>)}
            </ul>
            <div className="more"><button type="button" onClick={() => setView({ name: "home" })}>Back</button></div>
          </>
        )}

        {view.name === "tries" && (
          <>
            <p>{count === tries.length ? "All of them. Nicely done." : "Pick one and I'll take you there."}</p>
            <ul className="tries">
              {tries.map((t) => (
                <li key={t.label}>
                  <Link href={t.href} onClick={leave}><i aria-hidden="true">{done(t) ? "✓" : "○"}</i>{t.label}{done(t) && <span className="sr"> (done)</span>}</Link>
                </li>
              ))}
            </ul>
            <div className="more"><button type="button" onClick={() => setView({ name: "home" })}>Back</button></div>
          </>
        )}
      </div>
    </div>
  );
}

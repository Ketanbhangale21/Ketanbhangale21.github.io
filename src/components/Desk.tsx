"use client";

import { useRouter } from "next/navigation";
import { type KeyboardEvent, type PointerEvent, type ReactNode, useRef, useState } from "react";
import { caseStudies, earlierWork, experiment, profile } from "@/content/site";
import { toggleTheme } from "@/lib/theme";

const help = "Try: whoami, work, open <project>, stack <project>, experiment, earlier, theme, cv, clear";
const slugs = caseStudies.map((c) => c.slug).join("\n");

/** What the terminal prints. `open`, `cv` and `theme` also act, so they are handled in the component. */
export function run(input: string): string {
  const [cmd, arg = ""] = input.trim().toLowerCase().split(/\s+/);
  const project = caseStudies.find((c) => arg && c.slug.startsWith(arg));
  switch (cmd) {
    case "help": return help;
    case "whoami": return `${profile.name}, ${profile.title}, ${profile.location}`;
    case "work": case "ls": return slugs;
    case "open": return project ? `Opening ${project.title}` : `Which one?\n${slugs}`;
    case "stack": return project ? project.stack.join(", ") : `Which one?\n${slugs}`;
    case "experiment": return experiment.map((e) => `${e.dataset}: BM25 ${e.bm25}, dense ${e.dense}, hybrid ${e.hybrid} (${e.verdict})`).join("\n");
    case "earlier": return earlierWork.map((e) => e.title).join("\n");
    case "theme": return "Switched";
    case "cv": return "Opening the CV";
    default: return `${cmd}: not found. ${help}`;
  }
}

function Terminal() {
  const [log, setLog] = useState([{ input: "whoami", output: run("whoami") }, { input: "help", output: help }]);
  const body = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const submit = (form: HTMLFormElement) => {
    const input = String(new FormData(form).get("command") ?? "").trim();
    form.reset();
    if (!input) return;
    const [cmd, arg] = input.toLowerCase().split(/\s+/);
    if (cmd === "clear") return setLog([]);
    if (cmd === "theme") toggleTheme();
    if (cmd === "cv") window.open(profile.links.cv, "_blank");
    const project = cmd === "open" && arg && caseStudies.find((c) => c.slug.startsWith(arg));
    if (project) router.push(`/work/${project.slug}/`);
    setLog((l) => [...l, { input, output: run(input) }]);
    requestAnimationFrame(() => body.current?.scrollTo(0, body.current.scrollHeight));
  };

  return (
    <div className="terminal" ref={body}>
      <div role="log">
        {log.map((l, i) => (
          <pre key={i}>
            <b>&gt; {l.input}</b>
            {`\n${l.output}`}
          </pre>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); submit(e.currentTarget); }}>
        <label>
          <span aria-hidden="true">&gt;</span>
          <input name="command" aria-label="Terminal command" placeholder="type help" autoComplete="off" autoCapitalize="none" spellCheck={false} />
        </label>
      </form>
    </div>
  );
}

const windows: { id: string; title: string; body: ReactNode }[] = [
  ...earlierWork.map((e, i) => ({
    id: `app${i}`,
    title: e.title,
    body: (
      <div className="app">
        <p className="figure"><b>{e.figure}</b> {e.figureLabel}</p>
        <ul>{e.parts.map((p) => <li key={p}>{p}</li>)}</ul>
        <p>{e.line}</p>
      </div>
    ),
  })),
  { id: "terminal", title: "Terminal", body: <Terminal /> },
];

/** A small desktop: windows drag by their title bar (or with arrow keys), close, and reopen from the dock. On phones they stack. */
export function Desk() {
  const desk = useRef<HTMLDivElement>(null);
  const moved = useRef<Record<string, { x: number; y: number }>>({});
  const drag = useRef<{ id: string; x: number; y: number } | null>(null);
  const [order, setOrder] = useState(windows.map((w) => w.id));
  const [closed, setClosed] = useState<string[]>([]);

  const raise = (id: string) => setOrder((o) => (o.at(-1) === id ? o : [...o.filter((x) => x !== id), id]));

  const moveBy = (id: string, dx: number, dy: number) => {
    const win = desk.current!.querySelector<HTMLElement>(`[data-window="${id}"]`)!;
    const area = desk.current!.getBoundingClientRect();
    const box = win.getBoundingClientRect();
    const at = moved.current[id] ?? { x: 0, y: 0 };
    // Keep the whole title bar on the desk so a window can always be picked up again.
    const x = at.x + Math.min(area.right - box.right, Math.max(area.left - box.left, dx));
    const y = at.y + Math.min(area.bottom - 100 - box.top, Math.max(area.top - box.top, dy));
    moved.current[id] = { x, y };
    win.style.transform = `translate(${x}px, ${y}px)`;
  };

  const grab = (id: string) => (e: PointerEvent<HTMLElement>) => {
    raise(id);
    if ((e.target as Element).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id, x: e.clientX, y: e.clientY };
  };
  const pull = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    moveBy(d.id, e.clientX - d.x, e.clientY - d.y);
    drag.current = { ...d, x: e.clientX, y: e.clientY };
  };
  const drop = () => { drag.current = null; };
  const nudge = (id: string) => (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    const step = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
    if (!step) return;
    e.preventDefault();
    raise(id);
    moveBy(id, step[0], step[1]);
  };

  return (
    <div className="desk" ref={desk} data-ui>
      {windows.map((w) => (
        <section key={w.id} data-window={w.id} className={`window ${w.id}`} style={{ zIndex: order.indexOf(w.id) + 1 }} hidden={closed.includes(w.id)} aria-label={w.title} onPointerDown={() => raise(w.id)}>
          <header tabIndex={0} role="group" aria-label={`${w.title} title bar, move with the arrow keys`} onPointerDown={grab(w.id)} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop} onKeyDown={nudge(w.id)}>
            <h3>{w.title}</h3>
            <button type="button" aria-label={`Close ${w.title}`} onClick={() => setClosed((c) => [...c, w.id])}>
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" /></svg>
            </button>
          </header>
          {w.body}
        </section>
      ))}
      <div className="dock" role="group" aria-label="Open windows">
        {windows.map((w) => (
          <button key={w.id} type="button" aria-pressed={!closed.includes(w.id)} onClick={() => { setClosed((c) => c.filter((x) => x !== w.id)); raise(w.id); }}>
            {w.title}
          </button>
        ))}
      </div>
    </div>
  );
}

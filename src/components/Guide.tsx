"use client";

import { usePathname, useRouter } from "next/navigation";
import { type PointerEvent as Press, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Help } from "@/components/Help";
import { caseStudies, searchQuestions } from "@/content/site";
import { chooseWork, currentWork, firstWork, onWorkChange } from "@/lib/work";
import { watchTries } from "@/lib/tries";
import { ask, world } from "@/lib/world";

const VERT = `#version 300 es
out vec2 at;
void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0; gl_Position = vec4(at, 0.0, 1.0); }`;

// A small robot drawn by marching rays through distance functions, so it is solid from every side.
const FRAG = `#version 300 es
precision highp float;
precision highp int;
in vec2 at;
uniform float ratio, time, yaw, walk, phase, wave, blink, light;
uniform vec2 look;
uniform int gear;
uniform vec3 accent, blue;
out vec4 o;
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 v = p - a, w = b - a; return length(v - w * clamp(dot(v, w) / dot(w, w), 0.0, 1.0)) - r; }
float ring(vec3 p, float R, float r) { return length(vec2(length(p.xy) - R, p.z)) - r; }
vec2 near(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
vec3 body(vec3 p) {
  p.y -= abs(sin(phase)) * 0.05 * walk + sin(time * 2.0) * 0.008;
  p.xz = turn(yaw) * p.xz;
  return p;
}
vec3 head(vec3 q) {
  q -= vec3(0.0, 0.38, 0.0);
  q.xz = turn(look.x) * q.xz;
  q.yz = turn(-look.y) * q.yz;
  return q;
}
// x: distance, y: material (1 shell, 2 joint, 3 lamp, 4 visor, 5 coloured)
vec2 scene(vec3 p) {
  vec3 q = body(p), h = head(q);
  vec2 d = vec2(box(q - vec3(0.0, -0.2, 0.0), vec3(0.27, 0.23, 0.19), 0.13), 1.0);
  d = near(d, vec2(rod(q, vec3(0.0, 0.0, 0.0), vec3(0.0, 0.14, 0.0), 0.09), 2.0));
  d = near(d, vec2(length((q - vec3(0.0, -0.17, 0.185)) * vec3(1.0, 1.0, 2.0)) * 0.6 - 0.042, 3.0));
  float s = sin(phase) * walk;
  for (int i = 0; i < 2; i++) {
    float k = i == 0 ? -1.0 : 1.0;
    vec3 foot = vec3(k * 0.13, -0.74 + max(0.0, cos(phase) * -k) * 0.09 * walk, k * s * 0.2);
    d = near(d, vec2(rod(q, vec3(k * 0.13, -0.4, 0.0), foot, 0.055), 2.0));
    d = near(d, vec2(box(q - foot - vec3(0.0, -0.03, 0.05), vec3(0.105, 0.065, 0.15), 0.06), 5.0));
    vec3 hand = vec3(k * 0.42, -0.36, -k * s * 0.22);
    if (i == 1) hand = mix(hand, vec3(0.56 + 0.07 * sin(time * 9.0), 0.2, 0.1), wave);
    d = near(d, vec2(rod(q, vec3(k * 0.29, -0.08, 0.0), hand, 0.05), 2.0));
    d = near(d, vec2(length(q - hand) - 0.085, 5.0));
  }
  d = near(d, vec2(box(h, vec3(0.41, 0.3, 0.3), 0.17), 1.0));
  d = near(d, vec2(box(h - vec3(0.0, -0.01, 0.17), vec3(0.33, 0.21, 0.155), 0.13), 4.0));
  if (gear == 0) {
    d = near(d, vec2(rod(h, vec3(0.0, 0.28, 0.0), vec3(0.0, 0.45, 0.0), 0.018), 2.0));
    d = near(d, vec2(length(h - vec3(0.0, 0.48, 0.0)) - 0.055, 3.0));
  } else if (gear == 1) {
    d = near(d, vec2(min(ring(h - vec3(-0.15, 0.02, 0.35), 0.125, 0.018), ring(h - vec3(0.15, 0.02, 0.35), 0.125, 0.018)), 5.0));
    d = near(d, vec2(rod(h, vec3(-0.03, 0.04, 0.36), vec3(0.03, 0.04, 0.36), 0.015), 5.0));
  } else if (gear == 2) {
    d = near(d, vec2(max(ring(h - vec3(0.0, -0.02, 0.0), 0.43, 0.032), -h.y), 5.0));
    vec3 e = vec3(abs(h.x), h.yz) - vec3(0.43, -0.02, 0.0);
    d = near(d, vec2(box(e, vec3(0.06, 0.13, 0.13), 0.055), 5.0));
  } else {
    vec3 e = (h - vec3(0.0, 0.2, 0.0)) / vec3(0.43, 0.27, 0.37);
    d = near(d, vec2(max((length(e) - 1.0) * 0.27, 0.18 - h.y), 5.0));
    d = near(d, vec2(box(h - vec3(0.0, 0.2, 0.08), vec3(0.45, 0.022, 0.42), 0.02), 5.0));
  }
  return d;
}
void main() {
  vec3 ro = vec3(0.0, 0.12, 5.0), rd = normalize(vec3(at.x * ratio * 0.208, at.y * 0.208 - 0.032, -1.0));
  float t = 3.8, closest = 1.0;
  vec2 hit = vec2(1.0, 0.0);
  for (int i = 0; i < 56; i++) {
    hit = scene(ro + rd * t);
    closest = min(closest, hit.x);
    if (hit.x < 0.002 || t > 6.4) break;
    t += hit.x * 0.9;
  }
  if (hit.x > 0.02) { o = vec4(accent * 0.5, 0.5) * smoothstep(0.02, 0.0, closest); return; }
  vec3 p = ro + rd * t;
  vec2 e = vec2(0.002, -0.002);
  vec3 n = normalize(e.xyy * scene(p + e.xyy).x + e.yyx * scene(p + e.yyx).x + e.yxy * scene(p + e.yxy).x + e.xxx * scene(p + e.xxx).x);
  vec3 key = normalize(vec3(-0.5, 0.8, 0.7));
  float lit = max(0.0, dot(n, key));
  float spec = pow(max(0.0, dot(reflect(rd, n), key)), 40.0);
  float rim = pow(1.0 - max(0.0, dot(n, -rd)), 3.0);
  float shade = clamp(scene(p + n * 0.12).x / 0.12, 0.35, 1.0);
  vec3 base = hit.y < 1.5 ? mix(vec3(0.93, 0.95, 0.98), accent, 0.07) : hit.y < 2.5 ? vec3(0.2, 0.23, 0.3) : hit.y > 4.5 ? accent : vec3(0.02, 0.03, 0.05);
  vec3 c = base * (0.3 + 0.8 * lit) * shade + spec * 0.45 + mix(blue, accent, 0.5) * rim * 0.55 * (1.0 - light * 0.6);
  if (hit.y > 2.5 && hit.y < 3.5) c = accent * (0.9 + 0.35 * sin(time * 3.0)) + 0.15;
  if (hit.y > 3.5 && hit.y < 4.5) {
    vec3 h = head(body(p));
    vec2 f = h.xy - vec2(0.0, 0.02);
    vec2 eye = vec2(abs(f.x) - 0.145, f.y) * vec2(1.0, mix(0.72, 7.0, blink));
    float glow = smoothstep(0.062, 0.045, length(eye));
    vec2 m = f + vec2(0.0, 0.055);
    glow += smoothstep(0.014, 0.006, abs(length(m) - 0.055)) * step(m.y, -0.012);
    c += accent * glow * 1.15 + glow * 0.2;
  }
  o = vec4(c, 1.0);
}`;

const TOUR = ["numbers", "search", "work", "earlier", "skills", "questions", "contact"];

type Stop = { say: string; at: number; act?: { label: string; run: () => void } };
const go = (id: string) => (document.getElementById(id) ?? document.querySelector(`[data-guide="${id}"]`))?.scrollIntoView();

const aboutWork: Record<string, string> = {
  "logistics-ai-platform": "Antenna up. This inbox went from over 150 seconds to about 12.",
  "hybrid-vs-vector-retrieval": "Reading glasses on. Pick a benchmark: hybrid never clearly won.",
  "remedi-ecg": "Headphones on. Cut the network and watch the readings wait.",
  vastuprad: "Hard hat on. One site, three languages: try switching.",
};

/** A 3D robot that walks along the page with the visitor, explains the section on screen, gives a tour and answers questions. */
export function Guide() {
  const path = usePathname();
  const router = useRouter();
  const work = useSyncExternalStore(onWorkChange, currentWork, firstWork);
  const project = path.startsWith("/work/") ? path.split("/")[2] : work;
  const [section, setSection] = useState("top");
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [gone, setGone] = useState(false);
  const [restored, setRestored] = useState(0);
  const [tour, setTour] = useState(-1);
  const walker = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLButtonElement>(null);
  const live = useRef({ target: 0.9, gear: 0, wave: 0, held: null as { x: number; y: number } | null });
  const press = useRef({ x: 0, y: 0, moved: false });

  const nextProject = () => {
    const i = caseStudies.findIndex((c) => c.slug === work);
    const next = caseStudies[i + 1];
    if (next) {
      chooseWork(next.slug);
      go(`project-${next.slug}`);
    } else go("earlier");
  };

  const stops: Record<string, Stop> = {
    top: { say: "Hi! Tap me and ask anything about Ketan's work.", at: 0.97 },
    numbers: { say: "Every number here has a project behind it further down.", at: 0.05, act: { label: "Where does 12 s come from?", run: () => go("project-logistics-ai-platform") } },
    search: {
      say: "Each sphere is a passage from this site. Drag them, or I can ask something.",
      at: 0.95,
      act: { label: "Ask one for me", run: () => ask((world.question + 1) % searchQuestions.length) },
    },
    work: { say: aboutWork[work], at: 0.5, act: { label: work === caseStudies.at(-1)!.slug ? "Earlier work" : "Next project", run: nextProject } },
    earlier: { say: "Drag the windows around. The terminal takes real commands.", at: 0.99, act: { label: "Open the terminal", run: () => document.querySelector<HTMLInputElement>(".terminal input")?.focus() } },
    experience: { say: "One bar per job, all on the same timeline.", at: 0.04 },
    skills: { say: "Pick a skill and I'll light up the projects that used it.", at: 0.96 },
    questions: { say: "Short answers, each with its project attached.", at: 0.05 },
    contact: { say: "End of the walk. Your message opens in your own email app.", at: 0.98, act: { label: "Back to the top", run: () => scrollTo({ top: 0 }) } },
    case: { say: "This is the full story of this one.", at: 0.94, act: { label: "All work", run: () => router.push("/#work") } },
  };
  const touring = tour >= 0 && path === "/";
  const stop = (touring ? stops[TOUR[tour]] : stops[section]) ?? stops.top;

  useEffect(() => {
    live.current.gear = Math.max(0, caseStudies.findIndex((c) => c.slug === project));
    // The help panel opens at the right edge, so the robot goes and stands under it.
    live.current.target = menu ? 0.98 : stop.at;
  }, [project, stop.at, menu]);

  // The tour also starts from a case study: the page changes first, then the first stop scrolls in.
  useEffect(() => {
    if (tour < 0) return;
    if (path !== "/") router.push("/");
    else go(TOUR[tour]);
  }, [tour, path, router]);

  useEffect(watchTries, []);

  // Speak up at each new section, then go quiet. On a phone the bubble would cover the page, so it waits for a tap.
  useEffect(() => {
    const small = matchMedia("(max-width: 700px)").matches;
    live.current.wave = 1;
    const show = setTimeout(() => setOpen(!small), section === "top" ? 2600 : 500);
    const hide = setTimeout(() => setOpen(false), section === "top" ? 9500 : 7500);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, [section, work, path]);

  useEffect(() => {
    let frame = 0;
    const find = () => {
      frame = 0;
      let now = "top";
      for (const el of document.querySelectorAll<HTMLElement>("[data-guide], #contact")) {
        if (el.getBoundingClientRect().top < innerHeight * 0.6) now = el.dataset.guide ?? "contact";
      }
      setSection(now);
    };
    const queue = () => { frame ||= requestAnimationFrame(find); };
    queue();
    addEventListener("scroll", queue, { passive: true });
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", queue); };
  }, [path]);

  useEffect(() => {
    if (gone) return;
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    const button = body.current!;
    const el = walker.current!;
    if (!gl) {
      el.hidden = true;
      return;
    }
    button.append(canvas);
    // See World: a lost canvas is hidden, and drawn afresh once the graphics are back.
    const lost = (e: Event) => {
      e.preventDefault();
      canvas.style.visibility = "hidden";
    };
    const back = () => setRestored((n) => n + 1);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", back);
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error(`Guide: ${gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s)).join(" ")}`);
      el.hidden = true;
      return;
    }
    gl.useProgram(p);
    const u = (name: string) => gl.getUniformLocation(p, name);
    const at = Object.fromEntries(["ratio", "time", "yaw", "walk", "phase", "wave", "blink", "light", "look", "gear", "accent", "blue"].map((n) => [n, u(n)]));

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    let x = live.current.target, speed = 0, yaw = 0, phase = 0, walk = 0, wave = 0, time = 0, last = performance.now(), frame = 0;
    let gear = live.current.gear, spin = 0, seen = last, lift = 0, fall = 0;
    const look = { x: 0, y: 0, tx: 0, ty: 0 };
    let color = { accent: [0, 0, 0], blue: [0, 0, 0] };
    const readColors = () => {
      const css = getComputedStyle(root);
      const hex = (name: string) => [1, 3, 5].map((i) => parseInt(css.getPropertyValue(name).trim().slice(i, i + 2), 16) / 255);
      color = { accent: hex("--t-accent"), blue: hex("--t-blue") };
    };
    readColors();
    const theme = new MutationObserver(readColors);
    theme.observe(root, { attributes: true, attributeFilter: ["data-theme", "data-work"] });
    const shown = { accent: [...color.accent], blue: [...color.blue] };

    const point = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      look.tx = Math.max(-0.7, Math.min(0.7, (e.clientX - box.left - box.width / 2) / 520));
      look.ty = Math.max(-0.35, Math.min(0.45, (box.top + box.height * 0.3 - e.clientY) / 800));
      seen = performance.now();
    };
    addEventListener("pointermove", point, { passive: true });

    const size = () => {
      const dpr = Math.min(2, devicePixelRatio);
      canvas.width = Math.round(button.clientWidth * dpr);
      canvas.height = Math.round(button.clientHeight * dpr);
    };
    size();
    addEventListener("resize", size);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      const ease = (s: number) => 1 - Math.exp(-dt / s);
      const room = innerWidth - button.clientWidth;
      const gap = live.current.target * room - x * room;
      const { held } = live.current;
      if (held) {
        // Carried by the visitor; it stays where it is put until the next section.
        x = Math.max(0, Math.min(1, (held.x - button.clientWidth / 2) / Math.max(1, room)));
        live.current.target = x;
        lift = Math.max(0, Math.min(innerHeight - button.clientHeight, innerHeight - held.y - button.clientHeight / 2));
        speed = fall = 0;
      } else if (still.matches) {
        x = live.current.target;
        speed = 0;
      } else {
        // Walks, and hurries when left far behind.
        const want = Math.abs(gap) < 2 ? 0 : Math.sign(gap) * Math.min(620, Math.abs(gap) * 1.7 + 30);
        speed += (want - speed) * ease(0.16);
        x += Math.abs(gap) < 2 ? gap / Math.max(1, room) : (speed * dt) / Math.max(1, room);
      }
      if (!held && lift > 0) {
        fall += dt * 2600;
        lift = still.matches ? 0 : Math.max(0, lift - fall * dt);
      }
      const pace = Math.min(1, Math.abs(speed) / 90);
      walk += (pace - walk) * ease(0.1);
      phase += dt * (5 + Math.min(11, Math.abs(speed) / 38)) * Math.ceil(pace);
      if (live.current.gear !== gear && spin <= 0) spin = 1;
      if (spin > 0) {
        const before = spin;
        spin = still.matches ? 0 : Math.max(0, spin - dt / 0.7);
        if (before > 0.5 && spin <= 0.5) gear = live.current.gear;
      }
      const facing = Math.max(-1, Math.min(1, speed / 120)) * 1.15;
      yaw += (facing - yaw) * ease(0.12);
      // With no pointer around (a phone), look about a little.
      const alone = now - seen > 4000;
      look.x += ((alone ? Math.sin(time * 0.7) * 0.3 : look.tx) - look.x) * ease(0.14);
      look.y += ((alone ? 0.05 : look.ty) - look.y) * ease(0.14);
      live.current.wave = Math.max(0, live.current.wave - dt / 2.4);
      wave += ((live.current.wave > 0.05 && pace < 0.2 && !still.matches ? 1 : 0) - wave) * ease(0.14);
      for (const k of ["accent", "blue"] as const) color[k].forEach((v, i) => { shown[k][i] += (v - shown[k][i]) * ease(0.3); });

      el.style.transform = `translate3d(${(x * room).toFixed(1)}px,${(-lift).toFixed(1)}px,0)`;
      el.dataset.side = x > 0.5 ? "right" : "left";
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(at.ratio, canvas.width / canvas.height);
      gl.uniform1f(at.time, still.matches ? 0.5 : time);
      gl.uniform1f(at.yaw, yaw + (spin > 0 ? (1 - spin) * (1 - spin) * (3 - 2 * (1 - spin)) * Math.PI * 2 : 0));
      gl.uniform1f(at.walk, walk);
      gl.uniform1f(at.phase, phase);
      gl.uniform1f(at.wave, wave);
      gl.uniform1f(at.blink, !still.matches && time % 3.7 < 0.13 ? 1 : 0);
      gl.uniform1f(at.light, root.dataset.theme === "dark" ? 0 : 1);
      gl.uniform2f(at.look, look.x, look.y);
      gl.uniform1i(at.gear, gear);
      gl.uniform3fv(at.accent, shown.accent);
      gl.uniform3fv(at.blue, shown.blue);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      theme.disconnect();
      removeEventListener("pointermove", point);
      removeEventListener("resize", size);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", back);
      canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [gone, restored]);

  const grab = (e: Press<HTMLButtonElement>) => {
    press.current = { x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const carry = (e: Press<HTMLButtonElement>) => {
    const from = press.current;
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 8) from.moved = true;
    if (from.moved) live.current.held = { x: e.clientX, y: e.clientY };
  };
  const drop = () => { live.current.held = null; };
  const toggle = () => {
    if (press.current.moved) {
      press.current.moved = false;
      return;
    }
    live.current.wave = 1;
    setTour(-1);
    setOpen(false);
    setMenu(!menu);
  };
  const close = () => {
    setMenu(false);
    body.current?.focus({ preventScroll: true });
  };

  if (gone) return null;
  return (
    <>
      {menu && (
        <Help
          project={path.startsWith("/work/") ? project : undefined}
          prefer={project}
          onClose={close}
          onAnswer={() => { live.current.wave = 1; }}
          onTour={() => { setMenu(false); setTour(0); }}
          onHide={() => setGone(true)}
        />
      )}
      <div className="guide" ref={walker} data-at={touring ? "tour" : section}>
        <div className="bubble" data-open={(!menu && (open || touring)) || undefined} inert={menu || (!open && !touring)}>
          <p role="status">{stop.say}</p>
          {touring ? (
            <div className="steps">
              <button type="button" className="act" onClick={() => setTour(tour + 1 < TOUR.length ? tour + 1 : -1)}>{tour + 1 < TOUR.length ? "Next stop" : "Finish"}</button>
              <button type="button" className="plain" onClick={() => setTour(-1)}>Stop the tour</button>
              <span>{tour + 1} of {TOUR.length}</span>
            </div>
          ) : (
            stop.act && <button type="button" className="act" onClick={stop.act.run}>{stop.act.label}</button>
          )}
        </div>
        <button
          type="button"
          className="robot"
          ref={body}
          aria-label="Guide: ask a question, take a tour"
          aria-expanded={menu}
          onPointerDown={grab}
          onPointerMove={carry}
          onPointerUp={drop}
          onPointerCancel={drop}
          onClick={toggle}
        >
          {!menu && !touring && <span className="tag">Ask me</span>}
        </button>
      </div>
    </>
  );
}

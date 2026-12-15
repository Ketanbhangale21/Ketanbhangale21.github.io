"use client";

import { useEffect, useRef, useState } from "react";
import index from "@/content/index.json";
import { type Pixel, SCENES, type Scene, layout, random, world } from "@/lib/world";

const DISTANCE = 3.2; // camera to the z = 0 plane, where the screen is 2 units tall
const HITS = 4;
const BEAM = 110; // points per beam
const BALLS = index.passages.length + 1; // one per passage, plus the question

const PROJECT = `
uniform float time, aspect;
uniform vec2 tilt;
const float D = ${DISTANCE.toFixed(1)};
vec4 project(vec3 p) {
  float c = cos(tilt.x), s = sin(tilt.x);
  p.xz = mat2(c, -s, s, c) * p.xz;
  c = cos(tilt.y); s = sin(tilt.y);
  p.yz = mat2(c, s, -s, c) * p.yz;
  float z = D - p.z;
  return vec4(p.x * D / aspect, p.y * D, z * 1.0067 - 0.2007, z);
}`;

const POINTS_VERT = `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec4 a;
layout(location = 1) in vec4 b;
layout(location = 2) in vec3 rnd; // order, tint, size
uniform mat4 A, B;
uniform int kindA, kindB, mode; // mode: 0 dust, 1 ball, 2 beam, 3 link
uniform float mixAB, travel, pixel, intro, faceA, faceB, dimA, dimB, ballA, ballB, beam, presence, solid, still;
uniform vec2 pointer;
uniform vec3 accent, blue, ink, keyword;
out vec3 color;
out float alpha;
${PROJECT}
vec4 place(vec4 q, int kind, mat4 M, float face) {
  float light = abs(q.w);
  if (kind == 0) {
    if (q.w < 0.0) {
      // In the closing portrait (face > 1) the ring hangs below the eyes.
      if (face > 1.0) q.y -= 0.34;
      float r = length(q.xz), s = time * 0.16 / r, c = cos(s); s = sin(s);
      q.xz = mat2(c, s, -s, c) * q.xz;
      q.xy = mat2(0.96, -0.28, 0.28, 0.96) * q.xy;
      q.yz = mat2(0.93, 0.36, -0.36, 0.93) * q.yz;
    } else light = face * (solid > 0.5 ? 1.0 - 0.9 * q.w : 0.05 + 0.75 * q.w * q.w);
  } else if (kind == 1) {
    q.y += 0.11 * sin(q.x * 1.9 + time * 0.8) + 0.09 * sin(q.z * 2.3 - time * 0.9 + q.x * 0.7) + 0.03 * sin(q.x * 5.0 + q.z * 4.0 + time * 1.4);
  } else if (kind == 3) {
    float s = time * 0.05, c = cos(s); s = sin(s);
    q.xy = mat2(c, s, -s, c) * q.xy;
    q.z = mod(q.z + travel, 12.0) - 9.2;
    light *= smoothstep(-9.2, -5.0, q.z) * smoothstep(2.6, 1.4, q.z);
  }
  return vec4((M * vec4(q.xyz, 1.0)).xyz, light);
}
void main() {
  float k = clamp(mixAB * 1.7 - rnd.x * 0.7, 0.0, 1.0);
  k = k * k * (3.0 - 2.0 * k);
  vec4 p = mix(place(a, kindA, A, faceA) * vec4(1, 1, 1, dimA), place(b, kindB, B, faceB) * vec4(1, 1, 1, dimB), k);
  vec3 wild = vec3(sin(rnd.x * 91.0 + rnd.y * 37.0), cos(rnd.x * 57.0 + rnd.z * 71.0), sin(rnd.y * 83.0 + rnd.z * 29.0));
  float loose = 4.0 * k * (1.0 - k);
  p.xyz += wild * (loose * 0.42 + intro * intro * 1.6) * (1.0 - still);
  gl_Position = project(p.xyz);

  // Points part around the pointer.
  vec2 screen = gl_Position.xy / gl_Position.w;
  vec2 away = (screen - pointer) * vec2(aspect, 1.0);
  float push = mode < 2 ? 0.1 * exp(-dot(away, away) * 22.0) : 0.0;
  gl_Position.xy += normalize(away + 1e-4) / vec2(aspect, 1.0) * push * gl_Position.w;

  float z = gl_Position.w;
  float fog = clamp(1.0 - (z - D) / 7.5, 0.0, 1.0) * smoothstep(0.35, 1.1, z);
  color = rnd.y < 0.5 ? accent : rnd.y < 0.82 ? blue : rnd.y < 1.5 ? ink : rnd.y < 2.5 ? accent : rnd.y < 3.5 ? keyword : ink;
  if (mode == 1) {
    // Only the map keeps its white and keyword-coloured spheres: white ones would swallow the white name,
    // and the others are not the theme's colours, so drifting past the portrait they look like a mistake.
    if (rnd.y >= 0.82) color = mix(blue, color, rnd.y < 1.5 || rnd.y > 2.5 ? presence : 1.0);
    // Smaller away from the map, and smaller still right in front of the camera, where they would hide the text.
    gl_PointSize = pixel * mix(min(rnd.z, 0.06), rnd.z, presence) * D / z * smoothstep(1.0, 2.6, z);
    alpha = clamp(fog * 1.3, 0.0, 1.0) * mix(ballA, ballB, k);
  } else if (mode == 2) {
    float grown = clamp(beam * 1.4 - rnd.x * 0.4, 0.0, 1.0);
    float pulse = fract(a.w * 1.5 - time * 0.45 + rnd.x);
    alpha = step(a.w, grown) * (0.3 + 0.9 * pow(pulse, 6.0)) * presence;
    gl_PointSize = pixel * (0.012 + 0.016 * pow(pulse, 6.0)) * D / z;
  } else if (mode == 3) {
    alpha = 0.22 * presence * fog;
  } else {
    // Points that draw the face are finer, so it stays a face.
    float fine = mix(kindA == 0 && a.w > 0.0 ? 0.5 : 1.0, kindB == 0 && b.w > 0.0 ? 0.5 : 1.0, k);
    float s = pixel * (0.0045 + rnd.z * 0.0085) * fine * D / z;
    gl_PointSize = max(s, 1.2);
    // Close points blur into large, faint discs.
    alpha = p.w * fog * min(1.0, 12.0 / s) * (0.45 + 0.4 * rnd.z);
  }
}`;

const POINTS_FRAG = `#version 300 es
precision highp float;
precision highp int;
in vec3 color;
in float alpha;
uniform int mode;
uniform float solid;
uniform vec3 ground;
out vec4 o;
void main() {
  if (mode == 3) { o = vec4(color * alpha, alpha * solid); return; }
  vec2 d = gl_PointCoord * 2.0 - 1.0;
  float r = dot(d, d);
  if (r > 1.0) discard;
  if (mode == 1) {
    // A lit sphere: key light from the upper left, a cool rim from behind.
    vec3 n = vec3(d.x, -d.y, sqrt(1.0 - r));
    float key = max(0.0, dot(n, normalize(vec3(-0.5, 0.7, 0.6))));
    float spec = pow(max(0.0, dot(n, normalize(vec3(-0.35, 0.5, 1.0)))), 42.0);
    float rim = pow(1.0 - n.z, 3.0);
    vec3 c = color * (0.16 + 0.95 * key) + vec3(spec * 0.85) + color * rim * 0.5;
    float edge = smoothstep(1.0, 0.86, r);
    o = vec4(mix(ground, c, alpha) * edge, edge);
    return;
  }
  float f = alpha * (1.0 - r) * (1.0 - r * 0.5);
  if (solid > 0.5) f = min(1.0, f * 1.5);
  o = vec4(color * f, f * solid);
}`;

const FACE_VERT = `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec2 uv;
uniform mat4 M;
uniform float ratio;
out vec2 at;
${PROJECT}
void main() {
  at = uv;
  vec2 q = vec2((uv.x - 0.5) * ratio, uv.y - 0.5);
  float z = 0.2 * exp(-(q.x * q.x * 7.0 + (q.y - 0.14) * (q.y - 0.14) * 5.0));
  gl_Position = project((M * vec4(q, z, 1.0)).xyz);
}`;

const FACE_FRAG = `#version 300 es
precision highp float;
precision highp int;
in vec2 at;
uniform sampler2D photo;
uniform float gone, solid;
uniform vec3 accent, blue;
out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec2 uv = vec2(at.x, 1.0 - at.y);
  vec4 c = texture(photo, uv);
  float burn = noise(at * 9.0) * 0.55 + noise(at * 34.0) * 0.3 + noise(at * 110.0) * 0.15;
  burn = mix(burn, 1.0 - at.y, 0.25) * 0.9 + 0.05;
  if (burn < gone) discard;
  float glow = gone > 0.001 ? smoothstep(0.07, 0.0, burn - gone) : 0.0;
  // Light the outline from both sides so he stands in the same scene as the points.
  float left = c.a - texture(photo, uv - vec2(0.014, 0.004)).a;
  float right = c.a - texture(photo, uv + vec2(0.014, -0.004)).a;
  float base = smoothstep(0.0, 0.3, at.y);
  vec3 lit = c.rgb * (solid > 0.5 ? 1.0 : 1.06) + (accent * max(0.0, left) + blue * max(0.0, right)) * 0.55 * c.a * (1.0 - solid * 0.6);
  float a = c.a * base;
  if (a < 0.02) discard;
  o = vec4(mix(lit * base, accent * a, glow), a);
}`;

const GLOW_VERT = `#version 300 es
out vec2 at;
void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0; gl_Position = vec4(at, 0.999, 1.0); }`;
const GLOW_FRAG = `#version 300 es
precision highp float;
precision highp int;
in vec2 at;
uniform vec2 centre;
uniform float aspect, solid;
uniform vec3 tint;
out vec4 o;
void main() {
  vec2 d = (at - centre) * vec2(aspect, 1.0);
  float g = exp(-dot(d, d) * 0.9) * (solid > 0.5 ? 0.16 : 0.2);
  // A little grain keeps the falloff from banding.
  g += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - 0.5) / 160.0 * step(0.004, g);
  o = vec4(tint * g, g * solid);
}`;

// Per scene: brightness of the points and of the spheres (low where small text runs over them), and where the light sits.
const LOOK: Record<Scene, { dim: number; ball: number; light: [number, number]; warm: number }> = {
  portrait: { dim: 1, ball: 1, light: [0, 0.15], warm: 0 },
  sea: { dim: 0.95, ball: 0.85, light: [-0.4, -0.5], warm: 1 },
  map: { dim: 0.6, ball: 1, light: [0.35, 0], warm: 0.3 },
  tunnel: { dim: 1, ball: 0.8, light: [0, 0], warm: 1 },
  floor: { dim: 1, ball: 1, light: [0, -0.6], warm: 0.5 },
  strands: { dim: 0.42, ball: 0.5, light: [0.5, 0.2], warm: 0.2 },
};

type Uniforms = Record<string, WebGLUniformLocation | null>;

function program(gl: WebGL2RenderingContext, vert: string, frag: string) {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(`3D scene: ${gl.getProgramInfoLog(p)} ${gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s)).join(" ")}`);
  }
  const u: Uniforms = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(p, i)!;
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

type Program = ReturnType<typeof program>;

// Scale, then pitch, then yaw, then move; column-major.
function matrix(scale: number, x: number, y: number, yaw = 0, pitch = 0) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [cy * scale, sy * sp * scale, -sy * cp * scale, 0, 0, cp * scale, sp * scale, 0, sy * scale, -cy * sp * scale, cy * cp * scale, 0, x, y, 0, 1];
}

// Each passage is joined to its two nearest neighbours in the map.
const links = index.passages.flatMap((a, i) =>
  index.passages
    .map((b, j) => ({ j, d: Math.hypot(...a.pos.map((v, k) => v - b.pos[k])) }))
    .filter(({ j }) => j !== i)
    .sort((m, n) => m.d - n.d)
    .slice(0, 2)
    .flatMap(({ j }) => [i, j]),
);
const place = new Map(index.passages.map((p, i) => [p.id, i]));

async function readPortrait(img: HTMLImageElement) {
  await img.decode();
  const c = document.createElement("canvas");
  c.width = 170;
  c.height = Math.round((170 * img.naturalHeight) / img.naturalWidth);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  const pixels: Pixel[] = [];
  for (let y = 0; y < c.height; y++) {
    // Thin out towards the bottom, where the photo fades into the scene.
    const keep = Math.min(1, (c.height - y) / (c.height * 0.3));
    for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4;
      if (data[i + 3] < 140 || (x * 7 + y * 13) % 10 >= keep * 10) continue;
      pixels.push([(x + 0.5 - c.width / 2) / c.height, 0.5 - (y + 0.5) / c.height, data[i] / 255]);
    }
  }
  return pixels;
}

/**
 * One 3D scene behind the whole page. Every section names its shape with data-scene, and the same points
 * travel from shape to shape as the page scrolls, so sections need no backgrounds of their own.
 * WebGL2 without a library; if it is missing, the page shows the plain photo instead.
 */
export function World() {
  const host = useRef<HTMLDivElement>(null);
  const [restored, setRestored] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
    if (!gl) {
      root.dataset.world = "off";
      return;
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const count = innerWidth < 700 ? 8000 : 20000;
    let points: Program, face: Program, glow: Program;
    try {
      points = program(gl, POINTS_VERT, POINTS_FRAG);
      face = program(gl, FACE_VERT, FACE_FRAG);
      glow = program(gl, GLOW_VERT, GLOW_FRAG);
    } catch (e) {
      // A driver that rejects a shader costs the visitor the 3D, never the page.
      console.error(e);
      root.dataset.world = "off";
      return;
    }
    host.current!.append(canvas);

    const buffer = (data: Float32Array, usage: number = gl.STATIC_DRAW) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      return b;
    };
    const elements = (data: number[]) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(data), gl.STATIC_DRAW);
      return b;
    };

    const r = random(5);
    const dust = { rnd: buffer(Float32Array.from({ length: count * 3 }, r)), at: {} as Record<Scene, WebGLBuffer> };
    const balls = { rnd: buffer(new Float32Array(BALLS * 3), gl.DYNAMIC_DRAW), at: {} as Record<Scene, WebGLBuffer> };
    for (const s of SCENES) {
      dust.at[s] = buffer(layout(s, count, false));
      balls.at[s] = buffer(layout(s, BALLS, true), gl.DYNAMIC_DRAW);
    }
    const linkIndex = elements(links);
    const beams = { at: buffer(new Float32Array(HITS * 2 * BEAM * 4), gl.DYNAMIC_DRAW), rnd: buffer(new Float32Array(HITS * 2 * BEAM * 3), gl.DYNAMIC_DRAW) };

    const GRID = 36;
    const faceGrid = buffer(Float32Array.from({ length: (GRID + 1) ** 2 * 2 }, (_, i) => (i % 2 ? Math.floor(i / 2 / (GRID + 1)) : (i / 2) % (GRID + 1)) / GRID));
    const cells: number[] = [];
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      const i = y * (GRID + 1) + x;
      cells.push(i, i + 1, i + GRID + 1, i + 1, i + GRID + 2, i + GRID + 1);
    }
    const faceIndex = elements(cells);
    const texture = gl.createTexture();

    let shown = -1;
    const showQuestion = () => {
      const { pos, bm25, dense } = index.questions[world.question];
      shown = world.question;
      const sizes = random(9);
      const rnd = new Float32Array(BALLS * 3);
      for (let i = 0; i < BALLS; i++) rnd.set([sizes(), sizes() * 0.95, 0.034 + sizes() * 0.034], i * 3);
      const runs = [{ hits: bm25, tint: 3, bend: -0.16 }, { hits: dense, tint: 2, bend: 0.16 }];
      const at: number[] = [], extra: number[] = [];
      for (const { hits, tint, bend } of runs) {
        hits.slice(0, HITS).forEach(([id], n) => {
          const i = place.get(id as string)!;
          rnd.set([rnd[i * 3], tint, 0.1 - n * 0.01], i * 3);
          const to = index.passages[i].pos;
          for (let k = 0; k < BEAM; k++) {
            const s = k / (BEAM - 1), arc = Math.sin(s * Math.PI) * bend;
            at.push(pos[0] + (to[0] - pos[0]) * s, pos[1] + (to[1] - pos[1]) * s + arc, pos[2] + (to[2] - pos[2]) * s, s);
            extra.push(n / HITS, tint, 0);
          }
        });
      }
      beamPoints = at.length / 4;
      rnd.set([0, 4, 0.13], (BALLS - 1) * 3);
      gl.bindBuffer(gl.ARRAY_BUFFER, balls.rnd);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, rnd);
      gl.bindBuffer(gl.ARRAY_BUFFER, balls.at.map);
      gl.bufferSubData(gl.ARRAY_BUFFER, (BALLS - 1) * 16, Float32Array.from([...pos, 1]));
      gl.bindBuffer(gl.ARRAY_BUFFER, beams.at);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, Float32Array.from(at));
      gl.bindBuffer(gl.ARRAY_BUFFER, beams.rnd);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, Float32Array.from(extra));
    };
    let beamPoints = 0;

    // The page: where each scene starts, and the element (if any) that holds its shape.
    const stops = [...document.querySelectorAll<HTMLElement>("[data-scene]")].map((el) => ({
      el,
      scene: el.dataset.scene as Scene,
      slot: el.querySelector<HTMLElement>("[data-slot]"),
      top: 0,
    }));
    let w = 1, h = 1, sharp = Math.min(2, devicePixelRatio);
    const measure = () => {
      w = innerWidth;
      h = canvas.clientHeight || innerHeight;
      canvas.width = Math.round(w * sharp);
      canvas.height = Math.round(h * sharp);
      for (const s of stops) s.top = s.el.getBoundingClientRect().top + scrollY;
      wake();
    };

    let palette: Record<string, number[]> = {}, target = palette;
    let solid = 0;
    const readColors = () => {
      const css = getComputedStyle(root);
      const hex = (name: string) => {
        const n = parseInt(css.getPropertyValue(name).trim().slice(1), 16);
        return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
      };
      // The --t- names are the colours being faded to; the page's own may still be on their way.
      target = { accent: hex("--t-accent"), blue: hex("--t-blue"), ink: hex("--t-ink"), keyword: hex("--t-keyword"), ground: hex("--t-bg") };
      if (reduced.matches || !palette.accent) palette = structuredClone(target);
      solid = root.dataset.theme === "dark" ? 0 : 1;
      wake();
    };

    let frame = 0, last = performance.now(), time = 0, smooth = scrollY, ratio = 0;
    let intro = 0, hasFace = false;
    const pointer = { x: 9, y: 9, tx: 0, ty: 0, sx: 0, sy: 0 };
    const clamp = (v: number) => Math.min(1, Math.max(0, v));

    /** Which two scenes the page is between at this scroll position, and how far along. */
    const where = (y: number) => {
      let i = 0, t = 0;
      for (let n = 1; n < stops.length; n++) {
        // The opening is pinned, so it comes apart well before the next section arrives.
        const early = n === 1 && stops[0].el.classList.contains("hero");
        const p = early ? (y - h * 0.12) / (h * 1.15) : (y + h * 0.95 - stops[n].top) / (h * 0.8);
        if (p >= 1) i = n;
        else {
          t = clamp(p);
          break;
        }
      }
      return { i, t };
    };

    const transform = (n: number) => {
      const { scene, slot } = stops[n];
      if (scene === "tunnel" || scene === "sea" || scene === "floor") return matrix(1, 0, 0);
      if (scene === "strands") return matrix(1, 0, 0, 0.25, reduced.matches ? 0.4 : time * 0.18);
      if (!slot) return matrix(1.5, 0, 0);
      const box = slot.getBoundingClientRect();
      const x = ((box.left + box.width / 2 - w / 2) / h) * 2;
      const y = 1 - ((box.top + box.height / 2) / h) * 2;
      if (scene === "map") return matrix((Math.min(box.width, box.height * 1.15) / h) * 0.72, x, y, world.yaw, world.pitch);
      return matrix((box.height / h) * 2, x, y);
    };

    const draw = () => {
      const { i, t } = where(smooth);
      const a = stops[i], b = stops[i + 1] ?? a;
      const A = transform(i), B = stops[i + 1] ? transform(i + 1) : A;
      const isMap = (s: Scene) => (s === "map" ? 1 : 0);
      const presence = isMap(a.scene) * (1 - t) + isMap(b.scene) * t;
      if (shown !== world.question) showQuestion();

      const shared = (u: Uniforms) => {
        gl.uniform1f(u.time, time);
        gl.uniform1f(u.aspect, w / h);
        gl.uniform2f(u.tilt, pointer.sx * 0.16, pointer.sy * 0.1);
        gl.uniform1f(u.solid, solid);
        for (const name in palette) if (u[name]) gl.uniform3fv(u[name], palette[name]);
      };
      const attribute = (at: number, b: WebGLBuffer, size: number) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
      };

      gl.viewport(0, 0, canvas.width, canvas.height);
      // Opaque, because added light on a see-through canvas turns to red specks in Safari.
      const [red, green, deep] = palette.ground;
      gl.clearColor(red, green, deep, 1);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.DEPTH_TEST);

      // Light in the room, drifting from section to section.
      gl.useProgram(glow.p);
      gl.depthMask(false);
      shared(glow.u);
      const la = LOOK[a.scene], lb = LOOK[b.scene];
      const blend = (x: number, y: number) => x + (y - x) * t;
      const cool = blend(la.warm, lb.warm);
      gl.uniform2f(glow.u.centre, blend(la.light[0], lb.light[0]), blend(la.light[1], lb.light[1]));
      gl.uniform3fv(glow.u.tint, palette.accent.map((v, k) => v * (1 - cool) + palette.blue[k] * cool));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // The photo is solid, so points pass behind and in front of it.
      const gone = Math.max(intro, a.el.classList.contains("hero") ? clamp(t * 2.2 - 0.05) : 1);
      gl.depthMask(true);
      if (hasFace && i === 0 && gone < 1) {
        gl.useProgram(face.p);
        shared(face.u);
        gl.uniformMatrix4fv(face.u.M, false, A);
        gl.uniform1f(face.u.ratio, ratio);
        gl.uniform1f(face.u.gone, gone);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        attribute(0, faceGrid, 2);
        gl.disableVertexAttribArray(1);
        gl.disableVertexAttribArray(2);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faceIndex);
        gl.drawElements(gl.TRIANGLES, cells.length, gl.UNSIGNED_SHORT, 0);
      }

      const { u } = points;
      gl.useProgram(points.p);
      shared(u);
      gl.uniformMatrix4fv(u.A, false, A);
      gl.uniformMatrix4fv(u.B, false, B);
      gl.uniform1i(u.kindA, SCENES.indexOf(a.scene));
      gl.uniform1i(u.kindB, SCENES.indexOf(b.scene));
      gl.uniform1f(u.mixAB, t);
      gl.uniform1f(u.travel, time * 0.35 + (smooth / h) * 1.1);
      gl.uniform1f(u.pixel, canvas.height);
      gl.uniform1f(u.intro, intro);
      // While the photo is whole its own points stay hidden; in the footer the points are the portrait.
      const faceLight = (n: number) => (stops[n]?.el.classList.contains("hero") ? clamp(gone * 2.5) : 1.9);
      gl.uniform1f(u.faceA, faceLight(i));
      gl.uniform1f(u.faceB, faceLight(i + 1));
      gl.uniform1f(u.dimA, la.dim);
      gl.uniform1f(u.dimB, lb.dim);
      const ball = (n: number, look: typeof la) => (n === stops.length - 1 ? 0.45 : look.ball);
      gl.uniform1f(u.ballA, ball(i, la));
      gl.uniform1f(u.ballB, ball(i + 1, lb));
      gl.uniform1f(u.presence, presence * presence);
      gl.uniform1f(u.beam, reduced.matches ? 1 : clamp((performance.now() - world.askedAt - 200) / 1100));
      gl.uniform1f(u.still, reduced.matches ? 1 : 0);
      gl.uniform2f(u.pointer, pointer.x, pointer.y);

      gl.uniform1i(u.mode, 1);
      attribute(0, balls.at[a.scene], 4);
      attribute(1, balls.at[b.scene], 4);
      attribute(2, balls.rnd!, 3);
      gl.drawArrays(gl.POINTS, 0, BALLS);

      gl.depthMask(false);
      if (presence > 0.01) {
        gl.uniform1i(u.mode, 3);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, linkIndex);
        gl.drawElements(gl.LINES, links.length, gl.UNSIGNED_SHORT, 0);
      }

      gl.uniform1i(u.mode, 0);
      attribute(0, dust.at[a.scene], 4);
      attribute(1, dust.at[b.scene], 4);
      attribute(2, dust.rnd!, 3);
      gl.drawArrays(gl.POINTS, 0, count);

      if (presence > 0.01) {
        const M = a.scene === "map" ? A : B;
        gl.uniformMatrix4fv(u.A, false, M);
        gl.uniformMatrix4fv(u.B, false, M);
        gl.uniform1i(u.kindA, 2);
        gl.uniform1i(u.kindB, 2);
        gl.uniform1f(u.mixAB, 0);
        gl.uniform1i(u.mode, 2);
        attribute(0, beams.at!, 4);
        attribute(1, beams.at!, 4);
        attribute(2, beams.rnd!, 3);
        gl.drawArrays(gl.POINTS, 0, beamPoints);
      }
    };

    // If frames run long, draw fewer pixels rather than fewer frames.
    let slow = 0;
    const tick = (now: number) => {
      const gap = now - last;
      const dt = Math.min(50, gap);
      last = now;
      const ease = (ms: number) => 1 - Math.exp(-dt / ms);
      if (reduced.matches) {
        smooth = scrollY;
        intro = 0;
        if (world.turnTo !== null) world.yaw = world.turnTo;
        world.turnTo = null;
      } else {
        time += dt / 1000;
        smooth += (scrollY - smooth) * ease(110);
        intro = hasFace ? Math.max(0, intro - dt / 1900) : intro;
        for (const name in target) target[name].forEach((v, k) => { palette[name][k] += (v - palette[name][k]) * ease(300); });
        pointer.sx += (pointer.tx - pointer.sx) * ease(260);
        pointer.sy += (pointer.ty - pointer.sy) * ease(260);
        if (world.turnTo !== null) {
          const turn = Math.atan2(Math.sin(world.turnTo - world.yaw), Math.cos(world.turnTo - world.yaw));
          world.yaw += turn * ease(340);
          if (Math.abs(turn) < 0.01) world.turnTo = null;
        } else if (!world.dragging) {
          world.yaw += dt * 0.00006 + world.spin * dt;
          world.spin *= Math.exp(-dt / 420);
        }
        slow = gap > 24 && gap < 200 ? slow + 1 : Math.max(0, slow - 0.5);
        if (slow > 30 && sharp > 0.75) {
          sharp = Math.max(0.75, sharp * 0.75);
          slow = 0;
          canvas.width = Math.round(w * sharp);
          canvas.height = Math.round(h * sharp);
        }
      }
      draw();
      frame = reduced.matches ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    world.wake = wake;

    readColors();
    measure();
    const size = new ResizeObserver(measure);
    size.observe(document.body);
    addEventListener("resize", measure);
    addEventListener("scroll", wake, { passive: true });
    reduced.addEventListener("change", wake);
    const theme = new MutationObserver(readColors);
    theme.observe(root, { attributes: true, attributeFilter: ["data-theme", "data-work"] });
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = (e.clientX / w) * 2 - 1;
      pointer.y = 1 - (e.clientY / h) * 2;
      pointer.tx = pointer.x;
      pointer.ty = pointer.y;
    };
    addEventListener("pointermove", move, { passive: true });
    // Phones take the graphics away from busy or hidden pages. A lost canvas is opaque white, so hide it, and start over once they are back.
    const lost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frame);
      frame = -1;
      canvas.style.visibility = "hidden";
      root.dataset.world = "off";
    };
    const back = () => setRestored((n) => n + 1);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", back);

    let left = false;
    const img = document.querySelector<HTMLImageElement>("img[data-portrait]");
    const portrait = new Image();
    portrait.src = img?.currentSrc || img?.src || "/img/ketan-bhangale.webp";
    readPortrait(portrait)
      .then((pixels) => {
        if (left) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, dust.at.portrait);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, layout("portrait", count, false, pixels));
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, portrait);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        ratio = portrait.naturalWidth / portrait.naturalHeight;
        // He gathers out of the points, unless the plain photo is already on screen.
        intro = img && getComputedStyle(img).opacity === "0" ? 1 : 0;
        hasFace = true;
        root.dataset.world = "on";
        wake();
      })
      .catch(() => {}); // the plain photo stays

    return () => {
      left = true;
      cancelAnimationFrame(frame);
      size.disconnect();
      theme.disconnect();
      removeEventListener("resize", measure);
      removeEventListener("scroll", wake);
      removeEventListener("pointermove", move);
      reduced.removeEventListener("change", wake);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", back);
      world.wake = () => {};
      delete root.dataset.world;
      canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [restored]);

  return <div className="world" ref={host} aria-hidden="true" />;
}

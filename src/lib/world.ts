import index from "@/content/index.json";

// What the page tells the 3D scene. Written by Search, read every frame by World.
export const world = {
  question: 2,
  askedAt: 0,
  yaw: 0.6,
  pitch: 0.2,
  spin: 0,
  turnTo: null as number | null,
  dragging: false,
  wake: () => {},
};

const listeners = new Set<() => void>();
export function onAsk(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function ask(question: number) {
  const [x, , z] = index.questions[question].pos;
  world.question = question;
  world.askedAt = performance.now();
  // Bring the question to the front, slightly off axis so its beams fan out.
  world.turnTo = 0.5 - Math.atan2(x, z);
  world.wake();
  listeners.forEach((l) => l());
}

export const SCENES = ["portrait", "sea", "map", "tunnel", "floor", "strands"] as const;
export type Scene = (typeof SCENES)[number];

export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pixels of the portrait that are worth a point: [x, y, brightness], x and y in units of the image height, y up. */
export type Pixel = [number, number, number];

/**
 * Where every point sits in one scene, as x, y, z, brightness.
 * In "portrait" a negative brightness means the point orbits instead of belonging to the face.
 */
export function layout(scene: Scene, count: number, solid: boolean, pixels: Pixel[] = []): Float32Array {
  const r = random(SCENES.indexOf(scene) * 97 + (solid ? 1 : 2));
  const gauss = () => (r() + r() + r() + r() - 2) * 0.9;
  const out = new Float32Array(count * 4);
  const put = (i: number, x: number, y: number, z: number, w: number) => out.set([x, y, z, w], i * 4);

  for (let i = 0; i < count; i++) {
    if (scene === "portrait") {
      const pixel = !solid && i % 10 < 7 && pixels.length ? pixels[Math.floor(r() * pixels.length)] : null;
      if (pixel) {
        put(i, pixel[0], pixel[1], relief(pixel[0], pixel[1]) + 0.01, Math.max(0.02, pixel[2]));
      } else {
        const a = r() * Math.PI * 2;
        const band = solid ? 0.66 + r() * 0.5 : r() < 0.5 ? 0.72 + gauss() * 0.04 : 1.02 + gauss() * 0.13;
        put(i, Math.cos(a) * band, gauss() * (solid ? 0.06 : 0.025), Math.sin(a) * band, -(0.35 + r() * 0.65));
      }
    } else if (scene === "sea") {
      if (solid) put(i, (r() - 0.5) * 7, -0.5, -4.5 + r() * 5.5, 1);
      else put(i, (r() - 0.5) * 11, -0.62, 2 - Math.pow(r(), 0.8) * 8, 0.5 + r() * 0.5);
    } else if (scene === "map") {
      const p = index.passages[i % index.passages.length].pos;
      if (solid) put(i, p[0], p[1], p[2], 1);
      else if (i < index.words.length * 3) {
        const w = index.words[i % index.words.length] as number[];
        put(i, w[0] + gauss() * 0.02, w[1] + gauss() * 0.02, w[2] + gauss() * 0.02, 1);
      } else put(i, p[0] + gauss() * 0.2, p[1] + gauss() * 0.2, p[2] + gauss() * 0.2, 0.15 + r() * 0.4);
    } else if (scene === "tunnel") {
      const z = r() * 12;
      const strand = Math.floor(r() * 9) * ((Math.PI * 2) / 9);
      const a = strand + z * 0.42 + gauss() * (solid ? 0.3 : 0.1);
      const radius = (solid ? 1.15 : 1.35) + gauss() * 0.2;
      put(i, Math.cos(a) * radius * 1.35, Math.sin(a) * radius, z, 0.4 + r() * 0.6);
    } else if (scene === "floor") {
      const line = (n: number, size: number) => (Math.round(r() * n) / n - 0.5) * size;
      if (solid) put(i, line(20, 10), -0.74, 0.8 - Math.round(r() * 9) * 0.5, 1);
      else if (i % 2) put(i, line(20, 10), -0.8, 2 - r() * 8, 0.6 + r() * 0.4);
      else put(i, (r() - 0.5) * 10, -0.8, 2 - Math.round(r() * 16) * 0.5, 0.6 + r() * 0.4);
    } else {
      // One strand per role, wound into a single cable.
      const x = (r() - 0.5) * 7;
      const a = ((i % 5) / 5) * Math.PI * 2 + x * 1.5;
      const radius = 0.42 + (solid ? 0 : gauss() * 0.06);
      put(i, x, Math.cos(a) * radius, Math.sin(a) * radius, 0.4 + r() * 0.6);
    }
  }
  return out;
}

/** Depth of the portrait: a gentle dome that is highest at the face. The shader in World uses the same formula. */
export const relief = (x: number, y: number) => 0.2 * Math.exp(-(x * x * 7 + (y - 0.14) * (y - 0.14) * 5));

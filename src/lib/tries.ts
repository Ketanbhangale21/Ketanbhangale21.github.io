// The parts of the home page that respond to a visitor, ticked off as they are used. Kept in memory only.
export const tries = [
  { label: "Turn the 3D map by hand", href: "/#search", on: ".map" },
  { label: "Race the old inbox against the new one", href: "/#project-logistics-ai-platform", on: ".race button" },
  { label: "Cut the network on the ECG app", href: "/#project-remedi-ecg", on: ".ecg button" },
  { label: "Give the terminal a command", href: "/#earlier", on: ".terminal form" },
  { label: "Light up the projects behind a skill", href: "/#skills", on: ".skill-list button" },
];

const used = new Set<string>();
export const done = (t: (typeof tries)[number]) => used.has(t.on);
export const tried = () => used.size;

const listeners = new Set<() => void>();
export function onTried(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Listens for the first use of each one, from mouse, touch or keyboard. */
export function watchTries() {
  const check = (e: Event) => {
    if (e.type === "keydown" && !(e as KeyboardEvent).key.startsWith("Arrow")) return;
    for (const t of tries) {
      // Focusing the terminal is not a command, and tabbing past a button is not a press.
      const counts = t.on === ".map" ? e.type !== "click" && e.type !== "submit" : e.type === (t.on.endsWith("form") ? "submit" : "click");
      if (!counts || used.has(t.on) || !(e.target as Element).closest?.(t.on)) continue;
      used.add(t.on);
      listeners.forEach((l) => l());
    }
  };
  const events = ["click", "pointerdown", "keydown", "submit"];
  for (const name of events) document.addEventListener(name, check, { capture: true, passive: true });
  return () => { for (const name of events) document.removeEventListener(name, check, { capture: true }); };
}

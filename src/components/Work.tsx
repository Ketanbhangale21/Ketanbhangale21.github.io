"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { caseStudies } from "@/content/site";
import { chooseWork, chosenWork, currentWork, firstWork, onWorkChange, showWork } from "@/lib/work";
import { CaseCard } from "./CaseCard";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The projects as a deck: each card swings up over the last, and the one in front sets the theme of the whole site. */
export function Work() {
  const deck = useRef<HTMLDivElement>(null);
  const active = useSyncExternalStore(onWorkChange, currentWork, firstWork);

  useEffect(() => {
    const section = deck.current!.closest("section")!;
    const marks = [...deck.current!.querySelectorAll<HTMLElement>(".mark")];
    const filter = deck.current!.querySelector<HTMLElement>(".filter")!;
    const slots = [...deck.current!.querySelectorAll<HTMLElement>(".slot")];
    let frame = 0;
    const place = () => {
      frame = 0;
      const h = document.documentElement.clientHeight; // unlike innerHeight, steady while a phone's address bar slides away
      const area = section.getBoundingClientRect();
      filter.toggleAttribute("data-stuck", Math.abs(filter.getBoundingClientRect().top - parseFloat(getComputedStyle(filter).top)) < 2);
      if (area.top > h * 1.2 || area.bottom < -h * 0.2) {
        showWork(chosenWork());
        return;
      }
      const pinned = getComputedStyle(slots[0]).position === "sticky";
      const stick = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + parseFloat(getComputedStyle(marks[0]).scrollMarginTop);
      const tops = marks.map((m) => m.getBoundingClientRect().top - stick);
      let front = 0;
      slots.forEach((slot, n) => {
        if (tops[n] < h * 0.42) front = n;
        const card = slot.firstElementChild as HTMLElement;
        if (!pinned) {
          card.style.transform = card.style.opacity = "";
          return;
        }
        const arriving = clamp(tops[n] / (h * 0.85));
        const leaving = n + 1 < slots.length ? clamp(1 - tops[n + 1] / (h * 0.85)) : 0;
        card.style.transform = `perspective(1500px) translateY(${(arriving * 60 - leaving * 34).toFixed(1)}px) rotateX(${(arriving * -32 + leaving * 7).toFixed(2)}deg) scale(${(1 - leaving * 0.1 - arriving * 0.08).toFixed(3)})`;
        card.style.opacity = (1 - leaving * leaving).toFixed(2);
      });
      const inside = area.top < h * 0.5 && area.bottom > h * 0.5;
      showWork(inside ? caseStudies[front].slug : chosenWork());
    };
    const queue = () => { frame ||= requestAnimationFrame(place); };
    const size = new ResizeObserver(() => {
      for (const slot of slots) slot.style.setProperty("--tall", `${slot.offsetHeight}px`);
      queue();
    });
    for (const slot of slots) size.observe(slot);
    place();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
    };
  }, []);

  const pick = (slug: string) => {
    chooseWork(slug);
    document.getElementById(`project-${slug}`)?.scrollIntoView();
  };

  return (
    <div className="deck" ref={deck}>
      <div className="filter" role="group" aria-label="Show work by kind">
        {caseStudies.map((c) => (
          <button key={c.slug} type="button" aria-pressed={c.slug === active} onClick={() => pick(c.slug)}>
            {c.kind}
          </button>
        ))}
      </div>
      {caseStudies.flatMap((c) => [
        <i key={`${c.slug}-mark`} className="mark" id={`project-${c.slug}`} />,
        <div key={c.slug} className="slot"><CaseCard c={c} /></div>,
      ])}
    </div>
  );
}

"use client";

import { useEffect } from "react";

const SCANNABLE = ".card, .stat-card";

/**
 * A quiet "scanner edge" inside the workspace: lights up the border of
 * whichever card is under the mouse. One document-level listener, throttled to one update per
 * frame, writes --mx/--my on that card only. It never covers content or intercepts clicks.
 */
export function CursorSpotlight() {
  useEffect(() => {
    if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;

    let current: HTMLElement | null = null;
    let lastEvent: PointerEvent | null = null;
    let frame = 0;

    const apply = () => {
      frame = 0;
      if (!lastEvent) return;
      const card = lastEvent.target instanceof Element ? lastEvent.target.closest<HTMLElement>(SCANNABLE) : null;
      if (card !== current) {
        current?.classList.remove("is-scanned");
        card?.classList.add("is-scanned");
        current = card;
      }
      if (card) {
        const box = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${(lastEvent.clientX - box.left).toFixed(0)}px`);
        card.style.setProperty("--my", `${(lastEvent.clientY - box.top).toFixed(0)}px`);
      }
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      lastEvent = event;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const clear = () => { current?.classList.remove("is-scanned"); current = null; };

    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", clear);
    return () => {
      cancelAnimationFrame(frame);
      clear();
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", clear);
    };
  }, []);

  return null;
}

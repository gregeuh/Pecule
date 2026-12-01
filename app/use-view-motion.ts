"use client";

import { useLayoutEffect, useRef } from "react";
import { motionSettings } from "./ui-motion";
import { expandFromTap } from "./ux-motion";

/**
 * Short, interruptible feedback for destination or committed-filter changes.
 * With `pages`, a page opened from a card in the page grows from it (conseil « agrandir au lieu de remplacer »);
 * a page chosen in the bottom bar or the side menu, which people do all the time, simply appears.
 */
export function useViewMotion<T extends HTMLElement = HTMLElement>(destination: string, pages = false) {
  const surface = useRef<T>(null);
  const previous = useRef(destination),
    continuity = useRef(1);
  useLayoutEffect(() => {
    const changed = previous.current !== destination;
    previous.current = destination;
    const element = surface.current;
    if (!element || !changed || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (pages) {
      const grow = expandFromTap(element);
      return () => grow?.cancel();
    }
    const timing = motionSettings(element);
    const from = continuity.current < 1 ? Math.max(0.86, continuity.current) : 0.86;
    const animation = element.animate([{ opacity: from }, { opacity: 1 }], {
      duration: timing.state,
      easing: timing.ease,
    });
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => {
      if (reduced.matches || document.hidden) animation.cancel();
    };
    reduced.addEventListener("change", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      continuity.current = Number(getComputedStyle(element).opacity);
      animation.cancel();
      reduced.removeEventListener("change", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [destination, pages]);
  return surface;
}

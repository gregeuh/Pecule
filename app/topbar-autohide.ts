"use client";
import { useEffect, type RefObject } from "react";

/**
 * iPhone top bar: it slides away while scrolling down and comes back as soon as the page goes up a little (as in
 * Safari). Only on phones; at the top of the page it always shows. The status-bar strip stays covered (CSS).
 */
export function useTopbarAutohide(bar: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const phone = window.matchMedia("(max-width: 760px)");
    let last = window.scrollY;
    let hidden = false;
    let frame = 0;
    const set = (next: boolean) => {
      if (next === hidden) return;
      hidden = next;
      bar.current?.toggleAttribute("data-hidden", next);
    };
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - last;
      if (!phone.matches || y < 72) set(false);
      else if (delta > 8) set(true);
      else if (delta < -8) set(false);
      else return;
      last = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // A focused control in the bar (search, eye, Réglages) brings it back for keyboard users.
    const onFocus = (event: FocusEvent) => {
      if (bar.current?.contains(event.target as Node)) set(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("focusin", onFocus);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [bar]);
}

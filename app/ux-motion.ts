"use client";

/**
 * Small motions from « 10 conseils UX » (maquettes https://claude.ai/artifact/73Du5NoPqHjTA8Ez3kKdCR), used across the
 * app. Every one of them stays still when the device asks for reduced motion.
 */
const still = () => typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;

/* B · Agrandir au lieu de remplacer: the page grows from what was tapped. */
let lastTap: { rect: DOMRect; time: number } | null = null;
if (typeof document !== "undefined")
  document.addEventListener(
    "click",
    (event) => {
      const target = event.target instanceof Element ? event.target.closest("button, a, [role='button']") : null;
      // Only what sits in the page itself: the bottom bar and the side menu switch pages instantly (conseil 7).
      lastTap = target?.closest("#main-content")
        ? { rect: target.getBoundingClientRect(), time: performance.now() }
        : null;
      // A · the choice just tapped gets its pop (CSS in ux-motion.css). Safari does not focus tapped buttons.
      const radio = target?.closest("[role='radio']");
      if (radio instanceof HTMLElement) {
        radio.dataset.justChosen = "true";
        setTimeout(() => delete radio.dataset.justChosen, 700);
      }
    },
    true,
  );

/** True right after a tap inside the page, while the page it opens is being drawn. */
export function hasExpandOrigin() {
  return !!lastTap && performance.now() - lastTap.time < 600 && !still();
}

/** The new page opens from the tapped card: a rounded window widening to the whole page. */
export function expandFromTap(page: HTMLElement) {
  if (!hasExpandOrigin()) return null;
  const from = lastTap!.rect;
  lastTap = null;
  const to = page.getBoundingClientRect();
  const inset = [from.top - to.top, to.right - from.right, to.bottom - from.bottom, from.left - to.left].map((n) =>
    Math.max(0, Math.round(n)),
  );
  return page.animate(
    [
      { clipPath: `inset(${inset.map((n) => n + "px").join(" ")} round 16px)`, opacity: 0.6 },
      { clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1 },
    ],
    { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" },
  );
}

/* C · Changer d'icône avec un flou, révéler avec un masque. */
/** A short blur while an icon changes. */
export function blurSwap(icon: Element | null | undefined) {
  if (!icon || still()) return;
  icon.animate(
    [
      { filter: "blur(0px)", transform: "scale(1)", opacity: 1 },
      { filter: "blur(4px)", transform: "scale(.82)", opacity: 0.35, offset: 0.45 },
      { filter: "blur(0px)", transform: "scale(1)", opacity: 1 },
    ],
    { duration: 300, easing: "ease-out" },
  );
}

const amount = /\d\s?€|€\s?\d/;
/** Amounts shown again are unveiled from left to right, the visible ones only. */
export function unveilAmounts(root: ParentNode = document) {
  if (still()) return;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const seen = new Set<Element>();
      for (const scope of root.querySelectorAll("#main-content, .modal")) {
        const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const element = node.parentElement;
          if (!element || seen.has(element) || !amount.test(node.textContent ?? "")) continue;
          const box = element.getBoundingClientRect();
          if (!box.width || box.bottom < 0 || box.top > innerHeight) continue;
          seen.add(element);
          element.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], {
            duration: 420,
            delay: Math.min(140, Math.max(0, box.top / innerHeight) * 140),
            easing: "cubic-bezier(.4,0,.2,1)",
            fill: "backwards",
          });
        }
      }
    }),
  );
}

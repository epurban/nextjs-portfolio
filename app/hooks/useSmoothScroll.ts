import { animate } from "framer-motion";
import { useCallback, useLayoutEffect, useRef } from "react";

/** What a visitor does to scroll by themselves. */
const TAKEOVERS = ["wheel", "touchstart", "pointerdown", "keydown"];

const getScroller = () => document.querySelector("main")?.parentElement;

/**
 * Returns a function that scrolls the page to an element smoothly, or at once for visitors who prefer reduced motion.
 *
 * It doesn't use the browser's own smooth scroll, because that can't be stopped reliably: every page shares one scroll
 * area, so clicking a nav link during the scroll would open the next page partway down.
 */
export const useSmoothScroll = () => {
  const stopRef = useRef(() => {});

  // A plain effect would run after Next.js has moved the next page to its top.
  useLayoutEffect(
    () => () => {
      stopRef.current();
      // Next.js leaves the next page where it is if this one had only scrolled a little.
      getScroller()?.scrollTo({ top: 0, behavior: "instant" });
    },
    [],
  );

  return useCallback((element: Element) => {
    stopRef.current();
    const scroller = getScroller();
    if (!scroller || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return element.scrollIntoView();

    const distance = element.getBoundingClientRect().top - scroller.getBoundingClientRect().top - (parseFloat(getComputedStyle(element).scrollMarginTop) || 0);
    const end = Math.min(scroller.scrollTop + distance, scroller.scrollHeight - scroller.clientHeight);
    const listening = new AbortController();
    const animation = animate(scroller.scrollTop, end, {
      duration: 0.7,
      ease: [0.65, 0, 0.35, 1],
      onUpdate: (top) => scroller.scrollTo({ top, behavior: "instant" }),
      onComplete: () => listening.abort(),
    });
    stopRef.current = () => {
      animation.stop();
      listening.abort();
    };
    for (const name of TAKEOVERS) window.addEventListener(name, stopRef.current, { passive: true, signal: listening.signal });
  }, []);
};

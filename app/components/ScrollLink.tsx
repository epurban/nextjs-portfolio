"use client";

import { useSmoothScroll } from "@/hooks/useSmoothScroll";

/**
 * A link to a section of the same page. It scrolls by itself because next-view-transitions mishandles the browser's
 * own hash navigation: a second click freezes the page for seconds, and Back from the next page shows nothing.
 */
export const ScrollLink = ({ to, className, children }: { to: string; className?: string; children: React.ReactNode }) => {
  const scrollToElement = useSmoothScroll();

  const handleClick = (event: React.MouseEvent) => {
    const section = document.getElementById(to);
    // Leave opening in a new tab or window to the browser.
    if (!section || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    scrollToElement(section);
    // So that Tab carries on from there, as it does after a hash link. Needs tabIndex={-1} on the section.
    section.focus({ preventScroll: true });
  };

  return (
    <a href={`#${to}`} onClick={handleClick} className={className}>
      {children}
    </a>
  );
};

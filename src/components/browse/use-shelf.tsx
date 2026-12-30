import { startTransition, useCallback, useState, type ReactNode } from "react";

/**
 * How many posters to draw at first: enough to fill a phone and the way to the next few. And how
 * wide one is with the gap after it, which has to match the shelf's own classes.
 */
const looks = {
  shelf: { atFirst: 6, poster: "var(--spacing-poster)", gap: "var(--spacing) * 3" },
  small: { atFirst: 9, poster: "var(--spacing-poster-small)", gap: "var(--spacing) * 2.5" },
};
/** The rest is drawn when the end of those comes this close to the edge. */
const ahead = "0px 400px";

/**
 * Draws a sideways shelf a part at a time. A list of 340 titles drawn whole keeps a phone busy for
 * most of a second before it answers a tap. Until somebody scrolls that way, `rest` holds the
 * place of what is missing, so the shelf has its full length from the start. Give each item its
 * aria-posinset and aria-setsize, so a screen reader counts the whole shelf too.
 */
export function useShelf<Item>(titles: Item[], look: keyof typeof looks = "shelf"): { drawn: Item[]; rest: ReactNode } {
  const [all, setAll] = useState(false);
  const watch = useCallback((place: HTMLLIElement) => {
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && startTransition(() => setAll(true)),
      { root: place.parentElement, rootMargin: ahead },
    );
    observer.observe(place);
    return () => observer.disconnect();
  }, []);

  const { atFirst, poster, gap } = looks[look];
  const missing = all ? 0 : Math.max(0, titles.length - atFirst);
  if (missing === 0) return { drawn: titles, rest: null };
  const width = `calc(${missing} * (${poster} + ${gap}) - ${gap})`;
  return {
    drawn: titles.slice(0, atFirst),
    rest: <li ref={watch} aria-hidden="true" className="shrink-0" style={{ width }} />,
  };
}

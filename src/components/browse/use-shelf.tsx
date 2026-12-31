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

/** What stands under a poster: its name, and a score. */
type Words = { name: string; score: string | null };
/** A few of the longest names. The very longest does not always take the most lines. */
const longestFew = 4;

/**
 * Draws a sideways shelf a part at a time. A list of 340 titles drawn whole keeps a phone busy for
 * most of a second before it answers a tap. Until somebody scrolls that way, `rest` holds the
 * place of what is missing, so the shelf has its full length from the start. Give each item its
 * aria-posinset and aria-setsize, so a screen reader counts the whole shelf too. If there are words
 * under the posters, `words` gives them, so the shelf has its full height from the start as well.
 */
export function useShelf<Item>(titles: Item[], look: keyof typeof looks = "shelf", words?: (title: Item, index: number) => Words): { drawn: Item[]; rest: ReactNode } {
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
    rest: (
      <li ref={watch} aria-hidden="true" className="shrink-0" style={{ width }}>
        {words && <Room words={titles.map(words).slice(atFirst)} />}
      </li>
    ),
  };
}

/** As tall as the tallest of these will be, with nothing to see. It has the shapes of a shelf's items. */
function Room({ words }: { words: Words[] }) {
  const longest = words.toSorted((a, b) => b.name.length - a.name.length).slice(0, longestFew);
  return (
    <div className="invisible grid w-poster *:col-start-1 *:row-start-1">
      {longest.map(({ name, score }, index) => (
        <div key={index} className="flex flex-col gap-2">
          <span className="aspect-2/3" />
          <span className="text-14 leading-caption">{name}</span>
          {score !== null && <span className="min-h-4 text-13 font-semibold">{score}</span>}
        </div>
      ))}
    </div>
  );
}

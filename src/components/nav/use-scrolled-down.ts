import { useEffect, useState } from "react";

/** Small finger movements do not count as a change of direction. */
const threshold = 8;
/** Near the top the bar is always full size. */
const top = 24;

/** True while the reader is moving down the page, false as soon as they move up. */
export function useScrolledDown(pathname: string): boolean {
  const [state, setState] = useState({ pathname, down: false });

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const now = window.scrollY;
      if (now <= top) {
        last = now;
        setState({ pathname, down: false });
      } else if (Math.abs(now - last) >= threshold) {
        const down = now > last;
        last = now;
        setState((current) =>
          current.pathname === pathname && current.down === down ? current : { pathname, down },
        );
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // A new page starts with the full bar.
  return state.pathname === pathname && state.down;
}

import { BackLink } from "@/components/nav/back-link";
import { away, IgdbCredit, TmdbCredit } from "./credits";

/** For the two of you only, because it names IMDb. Friends have the other two on their own page. */
export function Credits() {
  return (
    <main className="narrow-page min-h-svh px-gutter pb-12">
      <div className="-mr-3 flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))]">
        <h1 className="type-display text-32">Credits</h1>
        <BackLink close fallback="/settings" />
      </div>
      <p className="mt-3 text-soft">Where the artwork, details and ratings come from.</p>
      <div className="mt-9 flex flex-col gap-6 border-t border-line pt-6 text-15 text-soft">
        <TmdbCredit />
        {/* Their wording too. */}
        <p>
          Ratings: Information courtesy of IMDb{" "}
          <span className="whitespace-nowrap">
            (
            <a href="https://www.imdb.com" target="_blank" rel="noreferrer" className={away}>
              https://www.imdb.com
            </a>
            ).
          </span>{" "}
          Used with permission.
        </p>
        <IgdbCredit />
      </div>
    </main>
  );
}

import Image from "next/image";

export const away =
  "relative inline-block font-medium text-ink underline underline-offset-3 before:absolute before:-inset-x-2 before:-inset-y-3";

/** Asked for by the services themselves. The wording is theirs, so it stays as it is. */
export function TmdbCredit() {
  return (
    <div>
      {/* Their approved logo, unchanged, and smaller than our own name. */}
      <Image src="/credits/tmdb.svg" alt="TMDB" width={92} height={12} unoptimized className="mb-2.5" />
      <p>
        Films and series: this application uses TMDB and the TMDB APIs but is not endorsed,
        certified, or otherwise approved by TMDB.
      </p>
    </div>
  );
}

export function IgdbCredit() {
  return (
    <p>
      Games: details and covers from{" "}
      <a href="https://www.igdb.com" target="_blank" rel="noreferrer" className={away}>
        IGDB.com
      </a>
      .
    </p>
  );
}

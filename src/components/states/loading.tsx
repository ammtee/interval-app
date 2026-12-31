/*
 * What shows while the list is on its way. The same shapes as the screens, holding still, so
 * nothing jumps when the titles arrive.
 */

const blank = "rounded-poster bg-raised-2";
const line = "rounded-bar bg-raised-2";

function Waiting() {
  return (
    <p role="status" className="sr-only">
      Loading your list
    </p>
  );
}

export function LoadingHome() {
  return (
    <main aria-busy="true" className="flex h-svh flex-col overflow-hidden pb-8 laptop:pb-28">
      <Waiting />
      <div className="mt-auto flex flex-col gap-3 px-gutter laptop:max-w-164">
        <div className={`${line} h-4 w-34`} />
        <div className={`${line} h-14 w-64`} />
        <div className={`${line} h-4 w-50`} />
        <div className="mt-3 h-button rounded-button bg-raised-2" />
      </div>
      <div className="mt-12 flex gap-2.5 px-gutter">
        {Array.from({ length: 12 }, (_, index) => (
          <div key={index} className={`${blank} aspect-2/3 w-poster-small shrink-0`} />
        ))}
      </div>
    </main>
  );
}

export function LoadingBrowse() {
  return (
    <main aria-busy="true" className="h-svh overflow-hidden pt-8">
      <Waiting />
      <div className={`${line} mx-gutter h-7 w-60`} />
      <div className={`${line} mx-gutter mt-6 h-4 w-72`} />
      {[0, 1, 2].map((shelf) => (
        <div key={shelf} className="mt-13">
          <div className={`${line} mx-gutter h-5 w-26`} />
          <div className="mt-3.5 flex gap-3 px-gutter">
            {Array.from({ length: 9 }, (_, index) => (
              <div key={index} className="w-poster shrink-0">
                <div className={`${blank} aspect-2/3`} />
                <div className={`${line} mt-2.5 h-3.5 w-3/4`} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </main>
  );
}

export function LoadingRows() {
  return (
    <main aria-busy="true" className="h-svh overflow-hidden px-gutter pt-9">
      <Waiting />
      <div className={`${line} h-8 w-40`} />
      <div className="mt-12 flex flex-col gap-3.5 laptop:grid laptop:grid-cols-2 laptop:gap-x-18 laptop:gap-y-5">
        {Array.from({ length: 10 }, (_, index) => (
          <div key={index} className="flex items-center gap-3.5">
            <div className={`${blank} aspect-2/3 w-14`} />
            <div className="flex flex-col gap-2">
              <div className={`${line} h-4 w-40`} />
              <div className={`${line} h-3.5 w-28`} />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

/** "See all": a heading over a grid of posters. */
export function LoadingGrid() {
  return (
    <main aria-busy="true" className="h-svh overflow-hidden px-gutter pt-9">
      <Waiting />
      <div className={`${line} h-8 w-40`} />
      <div className="mt-13 grid grid-cols-3 gap-x-3 gap-y-6 laptop:grid-cols-[repeat(auto-fill,var(--spacing-poster))]">
        {Array.from({ length: 18 }, (_, index) => (
          <div key={index}>
            <div className={`${blank} aspect-2/3`} />
            <div className={`${line} mt-2.5 h-3.5 w-3/4`} />
          </div>
        ))}
      </div>
    </main>
  );
}

/** Adding a title, or changing one: a heading over fields. */
export function LoadingForm() {
  return (
    <main aria-busy="true" className="narrow-page h-svh overflow-hidden px-gutter pt-9">
      <Waiting />
      <div className={`${line} h-8 w-40`} />
      <div className="mt-10 flex flex-col gap-10">
        {[0, 1, 2].map((field) => (
          <div key={field}>
            <div className={`${line} h-3.5 w-24`} />
            <div className={`${line} mt-3 h-9 w-full`} />
          </div>
        ))}
      </div>
    </main>
  );
}

/** Watch together: a name over the two bars. */
export function LoadingTogether() {
  return (
    <main aria-busy="true" className="flex h-svh flex-col items-center overflow-hidden pt-36">
      <Waiting />
      <div className={`${line} h-4 w-34`} />
      <div className="mt-14 flex gap-7.5">
        <div className={`${line} h-50 w-15`} />
        <div className={`${line} h-50 w-15`} />
      </div>
    </main>
  );
}

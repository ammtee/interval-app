/** Text whose digits keep a fixed width, so clocks and counts do not jump. */
export function Digits({ value }: { value: string }) {
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">
        {[...value].map((character, index) =>
          /[0-9]/.test(character) ? (
            <span key={index} className="digit-slot">
              {character}
            </span>
          ) : (
            <span key={index}>{character}</span>
          ),
        )}
      </span>
    </>
  );
}

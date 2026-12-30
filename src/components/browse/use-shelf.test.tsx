import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { useShelf } from "./use-shelf";

function Shelf({ length }: { length: number }) {
  const { drawn, rest } = useShelf(Array.from({ length }, (_, index) => index));
  return (
    <>
      {drawn.length} drawn{rest}
    </>
  );
}

it("draws only the start of a long shelf, and keeps the place of the rest", () => {
  const html = renderToStaticMarkup(<Shelf length={60} />);
  expect(html).toContain("6 drawn<li");
  expect(html).toContain("calc(54 *");
});

it("draws a short shelf whole", () => {
  expect(renderToStaticMarkup(<Shelf length={6} />)).toBe("6 drawn");
});

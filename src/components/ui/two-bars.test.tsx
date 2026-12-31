import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { TwoBars } from "./two-bars";

function bars(you: boolean, partner: boolean) {
  const html = renderToStaticMarkup(
    <TwoBars you={you} partner={partner} label="Who wants this" />,
  );
  return [...html.matchAll(/<rect[^>]*>/g)].map(([rect]) =>
    rect.includes('fill="currentColor"') ? "filled" : "empty",
  );
}

test("the left bar is you and the right bar is your partner", () => {
  expect(bars(true, false)).toEqual(["filled", "empty"]);
  expect(bars(false, true)).toEqual(["empty", "filled"]);
});

test("both and nobody", () => {
  expect(bars(true, true)).toEqual(["filled", "filled"]);
  expect(bars(false, false)).toEqual(["empty", "empty"]);
});

test("says what the bars mean", () => {
  const html = renderToStaticMarkup(
    <TwoBars you partner label="You both want this" />,
  );
  expect(html).toContain('role="img"');
  expect(html).toContain('aria-label="You both want this"');
});

test("with nothing to say, a screen reader passes over it", () => {
  const html = renderToStaticMarkup(<TwoBars you partner label="" />);
  expect(html).toContain('aria-hidden="true"');
  expect(html).not.toContain("role=");
});

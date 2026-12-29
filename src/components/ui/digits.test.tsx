import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Digits } from "./digits";

test("each digit gets a slot, and separators do not", () => {
  const html = renderToStaticMarkup(<Digits value="0:25:10" />);
  expect(html.match(/digit-slot/g)).toHaveLength(5);
  expect(html).toContain("<span>:</span>");
});

test("screen readers get the whole value once", () => {
  const html = renderToStaticMarkup(<Digits value="0:25:10" />);
  expect(html).toContain('<span class="sr-only">0:25:10</span>');
  expect(html).toContain('<span aria-hidden="true">');
});

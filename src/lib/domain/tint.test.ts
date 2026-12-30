import { describe, expect, it } from "vitest";
import { sizedArt } from "../art/sizes.ts";
import { contrast, fromHex, tintFrom } from "./tint.ts";

const flat = (red: number, green: number, blue: number, count = 100) =>
  Array.from({ length: count }, () => [red, green, blue]).flat();
const ink = fromHex("#F2F0EB");
const soft = fromHex("#A6A29A");

describe("tintFrom", () => {
  it.each([
    ["white", flat(255, 255, 255)], ["yellow", flat(255, 230, 0)], ["black", flat(0, 0, 0)],
    ["mid grey", flat(128, 128, 128)], ["sky", flat(120, 190, 240)], ["red", flat(230, 20, 20)],
  ])("%s leaves both text colours readable", (_, pixels) => {
    const tint = fromHex(tintFrom(Uint8Array.from(pixels)));
    expect(contrast(ink, tint)).toBeGreaterThanOrEqual(7);
    expect(contrast(soft, tint)).toBeGreaterThanOrEqual(4.5);
  });
  it("prefers a colour to a larger grey area", () => {
    const [red, green, blue] = fromHex(tintFrom(Uint8Array.from([...flat(120, 120, 120, 200), ...flat(20, 60, 160, 80)])));
    expect(blue).toBeGreaterThan(red);
    expect(blue).toBeGreaterThan(green);
  });
  it("copes with no pixels", () => expect(tintFrom(new Uint8Array())).toBe("#121211"));
});

describe("sizedArt", () => {
  it("asks TMDB for the next size up", () =>
    expect(sizedArt("https://image.tmdb.org/t/p/original/a.jpg", 276)).toBe("https://image.tmdb.org/t/p/w342/a.jpg"));
  it("asks IGDB for the next size up", () =>
    expect(sizedArt("https://images.igdb.com/igdb/image/upload/t_cover_big_2x/b.jpg", 138)).toBe("https://images.igdb.com/igdb/image/upload/t_cover_big/b.jpg"));
  it("leaves other pictures alone", () => expect(sizedArt("/sample/dark.svg", 100)).toBe("/sample/dark.svg"));
});

import { describe, expect, it } from "vitest";
import { sampleTitles } from "@/lib/sample/titles";
import { finishedMonths, finishedSince, shortDate } from "./finished";

describe("finished titles", () => {
  it("go by month, newest first", () => {
    const months = finishedMonths(sampleTitles);
    expect(months.map(({ label, titles }) => [label, titles.length])).toEqual([
      ["December", 3],
      ["November", 2],
    ]);
    expect(months[0].titles[0].title).toBe("Horizon Zero Dawn");
    expect(finishedSince(months)).toBe("5 since November");
  });
  it("name the year of an older month", () => {
    const [first] = sampleTitles;
    const old = { ...first, status: "finished" as const, finishedAt: Date.UTC(2025, 11, 3, 12) };
    const months = finishedMonths([...sampleTitles, old]);
    expect(months.at(-1)!.label).toBe("December 2025");
    expect(shortDate(old.finishedAt)).toBe("3 Dec");
  });
  it("say nothing when there are none", () => {
    expect(finishedSince(finishedMonths([]))).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { dueForRefresh, mostOld, releaseFields } from "./refresh";

const now = Date.parse("2027-04-01T15:00:00Z");
const ago = (days: number) => new Date(now - days * 24 * 60 * 60 * 1000).toISOString();
const row = (more: object) => ({
  status: "want" as const, release_date: "2014-11-05" as string | null, release_year: 2014 as number | null,
  release_label: null as string | null, details_at: ago(10) as string | null, ...more,
});

describe("what is looked up each day", () => {
  it("is every title that is not out yet, or came out since yesterday", () => {
    const soon = row({ release_date: "2027-06-01", release_year: 2027 });
    const label = row({ release_date: null, release_year: null, release_label: "TBA" });
    const today = row({ release_date: "2027-04-01", release_year: 2027 });
    expect(dueForRefresh([row({}), soon, label, today], now)).toEqual([soon, label, today]);
  });
  it("is not what was looked up a moment ago, or was finished", () => {
    const soon = { release_date: "2027-06-01", release_year: 2027 };
    expect(dueForRefresh([row({ ...soon, details_at: ago(0.1) }), row({ ...soon, status: "finished" })], now)).toEqual([]);
  });
  it("takes only some of the old ones, the oldest first", () => {
    const all = Array.from({ length: 340 }, (_, index) => row({ details_at: ago(151 + index) }));
    const due = dueForRefresh(all, now);
    expect(due).toHaveLength(mostOld);
    expect(due[0]).toBe(all[339]);
  });
});

describe("the dates that are saved", () => {
  const found = (releaseDate: string | null) => ({ releaseDate, year: releaseDate ? Number(releaseDate.slice(0, 4)) : null });
  it("follow a date that moved into another year", () => {
    expect(releaseFields(row({ release_date: "2027-12-20", release_year: 2027 }), found("2028-01-10")))
      .toEqual({ release_date: "2028-01-10", release_year: 2028, release_label: null });
  });
  it("keep a year the owner typed", () => {
    expect(releaseFields(row({ release_date: "2014-11-05", release_year: 2015 }), found("2014-11-06")).release_year).toBe(2015);
  });
  it("keep the year and the label when nothing is known", () => {
    expect(releaseFields(row({ release_date: null, release_year: 2027, release_label: "April 2027" }), found(null)))
      .toEqual({ release_date: null, release_year: 2027 });
  });
});

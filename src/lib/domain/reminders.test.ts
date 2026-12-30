import { expect, it } from "vitest";
import type { Partner } from "./partner";
import { remindersFor, type ReleaseRow } from "./reminders";

const me = "me";
const other = "other";
const her: Partner = { label: "Her", pronoun: "she" };
/** 6 in the evening in Riyadh. */
const now = Date.parse("2027-04-01T15:00:00Z");
const want = (user_id: string, created_at = "2027-01-01T10:00:00Z") => ({ user_id, created_at });
const title = (more: Partial<ReleaseRow> = {}): ReleaseRow => ({
  id: "1", title: "Kagurabachi", kind: "series", release_date: "2027-04-01", release_year: 2027, poster_url: null,
  wants: [want(me), want(other)], ...more,
});
const told = (row: ReleaseRow, who = me, at = now) => remindersFor(who, her, [row], at).map(({ title: first, body }) => [first, body]);

it("reads as in the picture", () => {
  expect(told(title())).toEqual([["Kagurabachi is out today", "Episode 1. You both want this."]]);
});
it("says who wants it, seen by the person who is told", () => {
  const row = title({ kind: "movie", wants: [want(other)] });
  expect(told(row)).toEqual([["Kagurabachi is out today", "She wants this."]]);
  expect(told(row, other)).toEqual([["Kagurabachi is out today", "You want this."]]);
});
it("is silent when nobody wants it, or on any other day", () => {
  expect(told(title({ wants: [] }))).toEqual([]);
  for (const release_date of ["2027-03-30", "2027-04-02", null]) expect(told(title({ release_date }))).toEqual([]);
});
it("goes by the day in Riyadh", () => {
  // Half past midnight there, while it is still the day before in London.
  expect(told(title(), me, Date.parse("2027-03-31T21:30:00Z"))).toHaveLength(1);
  expect(told(title(), me, Date.parse("2027-03-31T20:30:00Z"))).toEqual([]);
});
it("makes up for a day that was missed", () => {
  expect(told(title({ release_date: "2027-03-31" }))).toEqual([["Kagurabachi came out yesterday", "Episode 1. You both want this."]]);
  expect(told(title({ release_date: "2027-03-31", wants: [want(me, "2027-04-01T09:00:00Z")] }))).toEqual([]);
});
it("believes a year the owner typed over the date that was found", () => {
  expect(told(title({ release_year: 2028 }))).toEqual([]);
  expect(told(title({ release_year: null }))).toHaveLength(1);
});

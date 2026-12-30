import { describe, expect, it } from "vitest";
import { dayOf, releaseStatus } from "./release";

const today = "2026-12-30";
const status = (releaseDate: string | null, releaseYear: number | null, releaseLabel: string | null = null) =>
  releaseStatus({ releaseDate, releaseYear, releaseLabel }, today);

describe("release status", () => {
  it("goes by the full date, and counts the day itself as out", () => {
    expect(status("2026-12-29", 2026)).toBe("out");
    expect(status("2026-12-30", 2026)).toBe("out");
    expect(status("2026-12-31", 2026)).toBe("soon");
    expect(status("2027-04-03", null)).toBe("soon");
  });
  it("goes by the year without a date, and does not guess about this year", () => {
    expect(status(null, 2025)).toBe("out");
    expect(status(null, 2026)).toBe("unknown");
    expect(status(null, 2027)).toBe("soon");
  });
  it("believes a year the owner changed over the date that was found", () => {
    expect(status("2027-04-03", 2019)).toBe("out");
    expect(status("2019-04-03", 2027)).toBe("soon");
  });
  it("takes a loose date such as TBA as not out, and nothing at all as unknown", () => {
    expect(status(null, null, "TBA")).toBe("soon");
    expect(status(null, null)).toBe("unknown");
  });
});

it("a day turns at midnight in Riyadh, wherever this runs", () => {
  expect(dayOf(Date.UTC(2026, 11, 30, 20, 59))).toBe("2026-12-30");
  expect(dayOf(Date.UTC(2026, 11, 30, 21, 0))).toBe("2026-12-31");
});

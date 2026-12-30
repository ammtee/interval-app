import { expect, test } from "vitest";
import { inTheApp, offlineScreen } from "./screens";

test("the saved list shows the screens that only need the list", () => {
  expect(offlineScreen("/")).toEqual({ name: "home" });
  expect(offlineScreen("/browse")).toEqual({ name: "browse" });
  expect(offlineScreen("/title/abc")).toEqual({ name: "title", id: "abc" });
  expect(offlineScreen("/title/abc/season")).toEqual({ name: "season", id: "abc" });
});

test("screens that change something or need the other phone are not among them", () => {
  for (const path of ["/add", "/title/abc/edit", "/title/abc/together", "/swipe", "/settings", "/toString"]) {
    expect(offlineScreen(path), path).toBeNull();
  }
});

test("the worker leaves the friends' page, invites and the API alone", () => {
  for (const path of ["/s/abc", "/api/list", "/auth/callback", "/invite", "/sign-in", "/offline"]) {
    expect(inTheApp(path), path).toBe(false);
  }
  for (const path of ["/", "/browse", "/title/abc", "/search", "/settings", "/season"]) expect(inTheApp(path), path).toBe(true);
});

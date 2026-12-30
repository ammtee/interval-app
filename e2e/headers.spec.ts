import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "allow" });

test("no page breaks its own security policy", async ({ page }) => {
  const broken: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy|Permissions-Policy/i.test(message.text())) broken.push(`${page.url()}: ${message.text()}`);
  });
  for (const path of ["/", "/browse", "/title/whiplash", "/title/dark/season", "/swipe", "/add", "/settings", "/credits", "/sign-in", "/invite", "/s/sample-link-for-friends", "/offline"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(broken).toEqual([]);
});

test("the policy refuses other sites, and lets signing in go on", async ({ page, request }) => {
  const headers = (await request.get("/")).headers();
  const policy = headers["content-security-policy"];
  expect(policy).toContain("frame-ancestors 'none'");
  expect(policy).toMatch(/form-action 'self'.* https:\/\/accounts\.google\.com/);
  expect(policy).not.toMatch(/unsafe-eval|\*/);
  expect(headers["permissions-policy"]).toContain("microphone=()");

  await page.goto("/");
  const refused = await page.evaluate(() => new Promise((resolve) => {
    document.addEventListener("securitypolicyviolation", (event) => resolve(event.effectiveDirective), { once: true });
    const script = document.createElement("script");
    script.src = "https://example.com/other.js";
    document.head.append(script);
  }));
  expect(refused).toBe("script-src-elem");
});

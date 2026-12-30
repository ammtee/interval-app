import { expect, test } from "@playwright/test";

// These read the address, so the first thing a phone gets is the page without its content.
for (const url of ["/tonight", "/all?kind=movie&genre=Sci-fi", "/add", "/add/by-hand", "/title/whiplash/edit", "/title/dark/season", "/title/whiplash/together"]) {
  test(`${url} shows its shape while it loads`, async ({ request }) => {
    const first = await (await request.get(url)).text();
    expect(first).toContain('<main aria-busy="true"');
  });
}

test("the phone is not sent the code that only the server needs", async ({ page }) => {
  const scripts: Promise<string>[] = [];
  page.on("response", (reply) => {
    if (reply.url().includes("/_next/static/") && reply.url().endsWith(".js")) scripts.push(reply.text());
  });
  await page.goto("/title/whiplash", { waitUntil: "networkidle" });
  const code = await Promise.all(scripts);
  expect(code.length).toBeGreaterThan(0);
  // Zod names its errors, and that name survives minifying.
  expect(code.filter((text) => text.includes("ZodError"))).toEqual([]);
});

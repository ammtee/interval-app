import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { open, pages } from "./pages";

for (const url of pages) {
  test(`${url} passes the accessibility rules`, async ({ page }) => {
    await open(page, url);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
    expect(
      violations.map(({ id, impact, nodes }) => ({ id, impact, where: nodes.slice(0, 3).map((node) => `${node.target} ${node.any[0]?.message ?? ""}`) })),
    ).toEqual([]);
  });

  test(`${url} shows where the keyboard is`, async ({ page }) => {
    await open(page, url);
    const hidden = new Set<string>();
    for (let press = 0; press < 25; press += 1) {
      await page.keyboard.press("Tab");
      const bare = await page.evaluate(() => {
        const on = document.activeElement;
        if (!on || on === document.body || on.tagName === "NEXTJS-PORTAL") return null;
        // By touch, the caret shows which field it is. See field-focus in globals.css.
        if (on.matches("input, textarea") && !matchMedia("(any-pointer: fine)").matches) return null;
        const { outlineStyle, outlineWidth } = getComputedStyle(on);
        if (outlineStyle !== "none" && parseFloat(outlineWidth) >= 2) return null;
        return `${on.tagName} ${on.getAttribute("aria-label") ?? on.id ?? on.textContent}`;
      });
      if (bare) hidden.add(bare);
    }
    expect([...hidden]).toEqual([]);
  });
}

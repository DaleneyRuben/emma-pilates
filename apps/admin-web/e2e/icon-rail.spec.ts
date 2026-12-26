import { expect, test } from "@playwright/test";
import { signIn, sidebar } from "./support/session";

// Walkthrough 2026-11-04 n.º 1: «Promociones» once drew wider than the rail
// and lost its first letter. Since the Brand Book it is a 248 px card with
// 14 px labels; each label must still sit inside its own link.
test.describe("the sidebar", () => {
  for (const width of [1440, 1900]) {
    test(`fits every label inside the rail at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await signIn(page);
      const links = sidebar(page).getByRole("link");
      await expect(links).toHaveCount(9);

      const overflowing = await links.evaluateAll((elements) =>
        elements.flatMap((link) => {
          const text = link.querySelector("span");
          if (text === null) return ["a link with no label"];
          const range = document.createRange();
          range.selectNodeContents(text);
          const label = range.getBoundingClientRect();
          const box = link.getBoundingClientRect();
          return label.left < box.left || label.right > box.right
            ? [text.textContent]
            : [];
        }),
      );

      expect(overflowing).toEqual([]);
      // Follow-up 371: a nav row is 15 px, as its board.
      await expect(sidebar(page).getByRole("link").first()).toHaveCSS(
        "font-size",
        "15px",
      );
    });
  }
});

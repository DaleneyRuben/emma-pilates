import { expect, test, type Page } from "@playwright/test";
import { signIn } from "./support/session";

// UX-008 finding A2: the Session form owns dd/mm/aaaa and 24-hour time
// instead of the browser's locale picker. The browser itself is set to
// Europe/Madrid (playwright.config.ts), so a native input would not show this.
const openNewSession = async (page: Page) => {
  await signIn(page, "/horario");
  await expect(
    page.getByRole("heading", { level: 1, name: "Horario" }),
  ).toBeVisible();
  // A week with no classes left, as on a weekend, offers the button twice.
  await page
    .getByRole("button", { name: "Nueva clase", exact: true })
    .first()
    .click();
  const panel = page.getByRole("dialog", { name: "Nueva clase" });
  await expect(panel.getByLabel("Fecha")).toBeVisible();
  return panel;
};

test.describe("AW03 date and time fields", () => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 420, height: 860 },
  ]) {
    test(`types 21/10/2026 and 09:00 at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      const panel = await openNewSession(page);

      const date = panel.getByRole("textbox", { name: "Fecha" });
      const time = panel.getByRole("textbox", { name: "Hora" });
      await expect(date).toHaveAttribute("placeholder", "dd/mm/aaaa");
      await expect(time).toHaveAttribute("placeholder", "hh:mm");

      await date.pressSequentially("21102026");
      await time.pressSequentially("0900");

      await expect(date).toHaveValue("21/10/2026");
      await expect(time).toHaveValue("09:00");
      await expect(date).not.toHaveValue("10/21/2026");
      await expect(time).not.toHaveValue(/AM|PM/);
    });
  }
});

// Walkthrough 2026-11-04 n.º 4: Reglas del estudio's «Fecha de apertura» was
// the native date control and showed mm/dd/yyyy in an English browser. It
// only types here: a saved opening date would change what the other
// journeys may sell.
test.describe("AW36 Fecha de apertura", () => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 420, height: 860 },
  ]) {
    test(`types 01/12/2026 at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await signIn(page, "/ajustes/reglas-del-estudio");
      const date = page.getByRole("textbox", { name: "Fecha de apertura" });
      await expect(date).toHaveAttribute("placeholder", "dd/mm/aaaa");

      await date.pressSequentially("01122026");

      await expect(date).toHaveValue("01/12/2026");

      // With a date there: a click anywhere, then from its start.
      await page.keyboard.press("Tab");
      await date.click();
      await page.keyboard.type("15102027");
      await expect(date).toHaveValue("15/10/2027");
      for (let step = 0; step < 10; step += 1) {
        await page.keyboard.press("ArrowLeft");
      }
      await page.keyboard.type("01122026");
      await expect(date).toHaveValue("01/12/2026");

      await date.clear();
      await page.keyboard.type("01122026");
      await expect(date).toHaveValue("01/12/2026");
    });
  }
});

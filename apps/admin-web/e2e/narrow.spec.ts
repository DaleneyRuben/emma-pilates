import { expect, test } from "@playwright/test";
import { openFromMore, sidebar, signIn, tabBar } from "./support/session";

// The 420 px variant every admin screen has (design system → Admin Desktop
// Web Responsiveness, follow-up 345): the tab bar with «Más», bottom sheet, and
// one row per record.
test.use({ viewport: { width: 420, height: 860 } });

test("a narrow browser gets the tab bar, the bottom-sheet selector, and list rows", async ({
  page,
}) => {
  await signIn(page, "/estudio/personal");
  await expect(sidebar(page)).toHaveCount(0);

  await tabBar(page)
    .getByRole("link", { name: /^Clientas/ })
    .click();
  // Isabel stays. The clients journey closes Lucía, and the suite shares
  // one database, so this walk cannot depend on her still being there.
  await page.getByRole("button", { name: "Isabel Arce" }).click();
  const client = page.getByRole("dialog", { name: "Isabel Arce" });
  await expect(client).toHaveAttribute("data-presentation", "full-screen");
  await expect(
    client.getByRole("heading", { name: "Isabel Arce" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(client).toHaveCount(0);

  await openFromMore(page, "Gastos");
  await expect(
    page.getByRole("heading", { level: 1, name: "Gastos" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Sucursal Centro" }).click();
  const sheet = page.getByRole("dialog", { name: "Sucursal" });
  await expect(sheet).toHaveAttribute("data-side", "bottom");
  await sheet.getByRole("option", { name: /Equipetrol/ }).click();
  await expect(
    page.getByRole("button", { name: "Sucursal Equipetrol" }),
  ).toBeVisible();

  await openFromMore(page, "Personal");
  await expect(page.getByText("Mostrando 1–7 de 7 miembros")).toBeVisible();
  // FIX-088 (Tablas en celular A): the header row is hidden and each row is
  // a compact card: the name in bold, one detail line, the status.
  await expect(page.getByRole("columnheader", { name: "Rol" })).toBeHidden();
  const card = page.locator("tr[data-compact]").filter({
    hasText: "Paola Mendoza",
  });
  await expect(card.locator('[data-part="title"]')).toContainText(
    "Paola Mendoza",
  );
  await expect(card.locator('[data-part="detail"]')).toContainText(
    "Administradora",
  );
  await expect(card.locator("td[data-label]")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

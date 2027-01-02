import { expect, test, type Page } from "@playwright/test";
import { addDays, boliviaToday, weekStartOf } from "./support/bolivia";
import { openFromMore, signIn, sidebar, tabBar } from "./support/session";

// UX-011: a 13-inch laptop (1024 px) is a width the design does not draw.
// The week must still name each Session, and the report must keep
// month names and amounts on one line. 1440 and 420 stay as drawn. A
// block says its hour, its short type and its places.
const fullType = async (page: Page) => {
  const block = page
    .getByRole("table", { name: "Semana" })
    .getByRole("button", { name: /Reformer Pilates, 07:00/ })
    .first();
  await expect(block).toBeVisible();
  const type = block.getByText(/^(07:00 )?Reformer$/);
  await expect(type).toBeVisible();
  await expect(block.getByText(/^(\d+ lugares?|Llena.*)$/)).toBeVisible();
  const fitted = await type.evaluate(
    (node) => node.scrollWidth <= node.clientWidth + 1,
  );
  expect(fitted).toBe(true);
};

const nowrapFigures = async (page: Page, joined = false) => {
  // 9F: only several months have their table; the fixture's payments fall in
  // the last six.
  await page.getByRole("button", { name: "Últimos 6 meses" }).click();
  const months = page.getByRole("table", { name: "Mes por mes" });
  // FIX-090: whole amounts drop «,00».
  if (joined) {
    // On a phone a row's line joins its figures and parts between them.
    const line = months.getByText(/^Entró \D?Bs .* · Salió /).first();
    await expect(line).toBeVisible();
    const linesOfEach = await line.evaluate((node) => {
      const texts = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const counts: number[] = [];
      while (texts.nextNode()) {
        const words = texts.currentNode.textContent ?? "";
        for (const figure of words.matchAll(/Bs\s[\d.]+(,\d{2})?/g)) {
          const range = document.createRange();
          range.setStart(texts.currentNode, figure.index);
          range.setEnd(texts.currentNode, figure.index + figure[0].length);
          counts.push(range.getClientRects().length);
        }
      }
      return counts;
    });
    expect(linesOfEach.length).toBeGreaterThan(1);
    expect(new Set(linesOfEach)).toEqual(new Set([1]));
  } else {
    const amount = months.getByText(/^\D?Bs [\d.]+(,\d{2})?$/).first();
    await expect(amount).toBeVisible();
    await expect(amount).toHaveCSS("white-space", "nowrap");
  }
  // FIX-091 (W5 B): the three figures are Entró, Salió and Quedó.
  for (const name of ["Entró", "Salió", "Quedó"]) {
    await expect(
      page.getByRole("region", { name }).getByText(/Bs /).first(),
    ).toHaveCSS("white-space", "nowrap");
  }
};

test.describe("a 1024 px laptop", () => {
  test.use({ viewport: { width: 1024, height: 900 } });

  test("keeps the week and the report readable", async ({ page }) => {
    const monday = addDays(weekStartOf(boliviaToday()), 7);
    await signIn(page, `/horario?week=${monday}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Horario" }),
    ).toBeVisible();
    await expect(sidebar(page)).toBeVisible();
    await expect(tabBar(page)).toHaveCount(0);
    await fullType(page);

    await sidebar(page).getByRole("link", { name: "Informes" }).click();
    await page
      .getByRole("navigation", { name: "Páginas de Informes" })
      .getByRole("link", { name: "Dinero" })
      .click();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Dinero",
      }),
    ).toBeVisible();
    await nowrapFigures(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
});

// The menu scrolls on a low window: its last page was out of view.
test.describe("a low window", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("keeps the current page of the menu in view", async ({ page }) => {
    await signIn(page, "/ajustes/qr-del-estudio");
    await expect(
      page.getByRole("heading", { level: 1, name: "QR del estudio" }),
    ).toBeVisible();
    await expect(
      sidebar(page).getByRole("link", { name: "QR del estudio" }),
    ).toBeInViewport({ ratio: 1 });
  });
});

test.describe("the drawn widths", () => {
  test("keep the side menu at 1440 and the tab bar at 420", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const monday = addDays(weekStartOf(boliviaToday()), 7);
    await signIn(page, `/horario?week=${monday}`);
    await expect(sidebar(page)).toBeVisible();
    await fullType(page);
    expect((await sidebar(page).locator("..").boundingBox())?.width).toBe(248);

    await page.setViewportSize({ width: 420, height: 860 });
    await expect(sidebar(page)).toHaveCount(0);
    await expect(tabBar(page)).toBeVisible();
    await openFromMore(page, "Dinero");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Dinero",
      }),
    ).toBeVisible();
    await nowrapFigures(page, true);
  });
});

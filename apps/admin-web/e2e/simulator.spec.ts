import { expect, test, type Page } from "@playwright/test";
import { sidebar, signIn, tabBar } from "./support/session";

const openSimulator = async (page: Page) => {
  await signIn(page, "/informes/simulador");
  await expect(
    page.getByRole("heading", { level: 1, name: "Simulador" }),
  ).toBeVisible();
};

test("the administrator sees the three horizons", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSimulator(page);
  const projection = page.getByRole("region", { name: "Proyección" });
  await expect(
    projection.getByRole("row", { name: /3 meses Base/ }),
  ).toBeVisible();
  await expect(
    projection.getByRole("row", { name: /6 meses Bajo/ }),
  ).toBeVisible();
  await expect(
    projection.getByRole("row", { name: /12 meses Alto/ }),
  ).toBeVisible();
  await expect(projection.getByText("Bs 120.120")).toBeVisible();
});

test("a narrow browser still shows the three horizons", async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 860 });
  await openSimulator(page);
  await expect(sidebar(page)).toHaveCount(0);
  await expect(
    tabBar(page).getByRole("link", { name: /^Más/ }),
  ).toHaveAttribute("aria-current", "page");
  const projection = page.getByRole("region", { name: "Proyección" });
  await expect(
    projection.getByRole("row", { name: /3 meses Base/ }),
  ).toBeVisible();
  await expect(
    projection.getByRole("row", { name: /6 meses Bajo/ }),
  ).toBeVisible();
  await expect(
    projection.getByRole("row", { name: /12 meses Alto/ }),
  ).toBeVisible();
});

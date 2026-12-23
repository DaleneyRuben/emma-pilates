import { expect, type Page, type Request } from "@playwright/test";
import { fixtures } from "./environment";

/**
 * AW01: a fixture Staff Member (the Administrator unless named) signs in
 * and lands on Inicio, or on the page `path` names.
 */
export async function signIn(
  page: Page,
  path = "/",
  account: { email: string; name: string } = fixtures.administrator,
): Promise<void> {
  await page.goto(path);
  await page.getByLabel("Correo electrónico").fill(account.email);
  await page.getByLabel("Contraseña", { exact: true }).fill(fixtures.password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  // The phone keeps the account cell on «Más».
  const phone = (page.viewportSize()?.width ?? 1280) < 1024;
  await expect(
    phone
      ? tabBar(page)
      : page.getByRole("button", { name: `Tu cuenta: ${account.name}` }),
  ).toBeVisible();
}

/** The phone's floating tab bar (follow-up 345). */
export const tabBar = (page: Page) =>
  page
    .getByRole("navigation", { name: "Secciones" })
    .filter({ has: page.getByRole("link", { name: /^Más/ }) });

/** Opens a page the tab bar does not hold, from «Más». */
export async function openFromMore(
  page: Page,
  name: string | RegExp,
): Promise<void> {
  await tabBar(page).getByRole("link", { name: /^Más/ }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Más" }),
  ).toBeVisible();
  await page.getByRole("main").getByRole("link", { name }).click();
}

/** The side menu, present from the lg breakpoint up. */
export const sidebar = (page: Page) =>
  page
    .getByRole("navigation", { name: "Secciones" })
    .filter({ hasNot: page.getByRole("link", { name: /^Más/ }) });

/**
 * Counts the page's `/api/` requests from now on; `settled()` waits until
 * none is in flight, so a session ended behind the browser's back cannot
 * answer one of them 401 and send the page to Login a moment later.
 */
export function trackApiRequests(page: Page): { settled: () => Promise<void> } {
  const inFlight = new Set<Request>();
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/")) {
      inFlight.add(request);
    }
  });
  const finish = (request: Request) => inFlight.delete(request);
  page.on("requestfinished", finish);
  page.on("requestfailed", finish);
  return {
    settled: () => expect.poll(() => inFlight.size).toBe(0),
  };
}

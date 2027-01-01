import { expect, test } from "@playwright/test";
import { boliviaToday } from "./support/bolivia";
import { openFromMore, signIn } from "./support/session";

test("reads the month and asks a question at 1440 and 420", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // Whether the month had classes depends on the day the test runs.
  const month = boliviaToday().slice(0, 7);
  const read = page.waitForResponse(
    (response) =>
      response.url().includes("/reports/kpis") &&
      response.url().includes(`month=${month}`),
  );
  await signIn(page, "/informes");
  const { sessionsHeld } = (await (await read).json()) as {
    sessionsHeld: number;
  };
  await expect(
    page.getByRole("heading", { level: 1, name: "El mes" }),
  ).toBeVisible();
  const report = page.getByRole("region", { name: "Tus clases" });
  await expect(report).toBeVisible();
  await expect(report).toContainText(
    sessionsHeld === 0
      ? /No se dieron clases en /
      : sessionsHeld === 1
        ? /se dio 1 clase\./
        : `se dieron ${sessionsHeld} clases.`,
  );
  await expect(report.getByLabel("Pregunta sobre el mes")).toBeVisible();

  await report.getByRole("button", { name: "Preguntar" }).click();
  await report.getByLabel("Pregunta sobre el mes").fill("ocupación");
  await report.getByRole("button", { name: "Preguntar" }).click();
  await expect(report).toContainText(
    sessionsHeld === 0
      ? /PreguntarNo se dieron clases en /
      : /PreguntarEn .*(lugares .*se reserv|no se reservó ningún lugar)/,
  );

  await report.getByLabel("Pregunta sobre el mes").fill("Ana Mendoza");
  await report.getByRole("button", { name: "Preguntar" }).click();
  await expect(report).toContainText("Solo puedo responder sobre el mes.");
  // The name stays in the field, where it was typed, and nowhere else.
  await expect(report.getByLabel("Pregunta sobre el mes")).toHaveValue(
    "Ana Mendoza",
  );
  const told = await report.evaluate((region) => {
    const copy = region.cloneNode(true) as HTMLElement;
    for (const field of copy.querySelectorAll("textarea")) field.remove();
    return copy.textContent;
  });
  expect(told).toContain("Solo puedo responder sobre el mes.");
  expect(told).not.toContain("Ana");

  await page.setViewportSize({ width: 420, height: 860 });
  await openFromMore(page, "El mes");
  await expect(report).toBeVisible();
  await expect(
    page.getByRole("list", { name: "El mes en cifras" }),
  ).toBeVisible();
});

import { expect, test } from "@playwright/test";
import { openFromMore, signIn } from "./support/session";

test("reads the month and asks a question at 1440 and 420", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, "/informes");
  await expect(
    page.getByRole("heading", { level: 1, name: "El mes" }),
  ).toBeVisible();
  const report = page.getByRole("region", { name: "Tus clases" });
  await expect(report).toBeVisible();
  await expect(report).toContainText(/se dio 1 clase|se dieron (\d+ )?clases/);
  await expect(report.getByLabel("Pregunta sobre el mes")).toBeVisible();

  await report.getByRole("button", { name: "Preguntar" }).click();
  await report.getByLabel("Pregunta sobre el mes").fill("ocupación");
  await report.getByRole("button", { name: "Preguntar" }).click();
  await expect(report).toContainText(
    /Preguntar(En .* lugares|En .*no se reservó|No se dieron clases en )/,
  );

  await report.getByLabel("Pregunta sobre el mes").fill("Ana Mendoza");
  await report.getByRole("button", { name: "Preguntar" }).click();
  await expect(report).toContainText(
    /Solo puedo responder sobre (los indicadores del|el) mes\./,
  );
  await expect(report).not.toContainText("Ana");

  await page.setViewportSize({ width: 420, height: 860 });
  await openFromMore(page, "El mes");
  await expect(report).toBeVisible();
  await expect(
    page.getByRole("list", { name: "El mes en cifras" }),
  ).toBeVisible();
});

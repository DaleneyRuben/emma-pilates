import { expect, test } from "@playwright/test";
import { sendTransfer } from "./support/api";
import { signIn } from "./support/session";

// AW28/AW29 through the real backend and the real receipt the worker
// finalised: one transfer confirmed, the other rejected with a reason, and
// both decided in the Todos filter afterwards.
test("confirms one transfer and rejects another with a reason", async ({
  page,
}) => {
  await sendTransfer("mariana@example.com");
  await sendTransfer("sofia@example.com");
  await signIn(page, "/dinero/pagos");
  // FIX-091 (W4 B): the review queue's count is on its chip.
  const queue = page
    .getByRole("group", { name: "Estado" })
    .getByRole("button", { name: /^Por revisar/ });
  await expect(queue).toHaveText("Por revisar · 2");

  await page.getByRole("button", { name: "Mariana Peña", exact: true }).click();
  const panel = page.getByRole("region", { name: "Mariana Peña" });
  await expect(panel.getByText("Monto a verificar")).toBeVisible();
  // Mariana has no earlier Plan, so this sale reserves her founder place
  // and the panel shows the 15 % price.
  await expect(panel.getByText("Bs 476", { exact: true })).toBeVisible();
  await expect(panel.getByText("Enviado")).toBeVisible();
  const receipt = panel.getByRole("img", {
    name: "Comprobante de Mariana Peña",
  });
  await expect(receipt).toBeVisible();
  // The receipt is read straight from the API, never cached.
  // It is visible before its bytes arrive.
  await expect
    .poll(() => receipt.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await panel.getByRole("button", { name: "Ver en grande" }).click();
  const enlarged = page.getByRole("dialog", { name: "Comprobante ampliado" });
  await expect(enlarged).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(enlarged).toHaveCount(0);
  await expect(panel.getByText("Monto a verificar")).toBeVisible();

  await panel.getByRole("button", { name: "Confirmar pago" }).click();
  const confirm = page.getByRole("alertdialog", {
    name: "¿Confirmar el pago de Mariana Peña?",
  });
  await confirm.getByRole("button", { name: "Confirmar pago" }).click();
  await expect(
    page.getByText(
      "Pago de Mariana Peña confirmado: su plan Paquete de 8 clases empieza hoy.",
    ),
  ).toBeVisible();
  await expect(panel).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Mariana Peña", exact: true }),
  ).toHaveCount(0);
  await expect(queue).toHaveText("Por revisar · 1");

  await page.getByRole("button", { name: "Sofía Guzmán", exact: true }).click();
  const next = page.getByRole("region", { name: "Sofía Guzmán" });
  await expect(next.getByText("Monto a verificar")).toBeVisible();
  await next.getByRole("button", { name: "Rechazar" }).click();
  const reason = next.getByRole("textbox", { name: "Motivo del rechazo" });
  await expect(reason).toBeFocused();
  const reject = next.getByRole("button", { name: "Confirmar rechazo" });
  await reject.click();
  await expect(next.getByText("Falta 1 dato para guardar")).toBeVisible();
  await reason.fill("El monto no coincide con el pago recibido.");
  await reject.click();
  await expect(
    page.getByText("Pago de Sofía Guzmán rechazado: le avisamos el motivo."),
  ).toBeVisible();
  await expect(queue).toHaveText("Por revisar");

  // Decided Payments stay as history under Todos. A rejected one never opens
  // again; a confirmed sale opens to read about its invoice (3-A5-05).
  await page.goto("/dinero/pagos?status=all");
  const mariana = page.getByRole("row", { name: /Mariana Peña/ });
  await expect(mariana.getByText("Confirmado")).toBeVisible();
  const sofia = page.getByRole("row", { name: /Sofía Guzmán/ });
  await expect(sofia.getByText("Rechazado")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sofía Guzmán", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Mariana Peña", exact: true }).click();
  await expect(
    page.getByText("La clienta no la pidió al pagar."),
  ).toBeVisible();
});

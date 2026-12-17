import { expect, test } from "@playwright/test";
import { bounceEmail, inviteClient, sendTransfer } from "./support/api";
import { signIn } from "./support/session";

// AW22 through the real backend: the closure the rules refuse (a transfer
// awaiting review, ADR-0097), then one that goes through and erases the
// Client from the list.
test("refuses to close a Client with a transfer in review, then closes another", async ({
  page,
}) => {
  await sendTransfer("sofia@example.com");
  await signIn(page, "/clientas");
  await expect(page.getByText("Mostrando 6 de 6 clientas")).toBeVisible();

  await page.getByRole("button", { name: "Sofía Guzmán" }).click();
  const sofia = page.getByRole("dialog", { name: "Sofía Guzmán" });
  await sofia.getByRole("button", { name: "Cerrar cuenta" }).click();
  const refused = page.getByRole("alertdialog", {
    name: "¿Cerrar la cuenta de Sofía Guzmán?",
  });
  // Refused at once (follow-up 337i, Option A): the reason in one neutral
  // line and «Ir a Pagos», with no closure button at all.
  await expect(refused.getByRole("status")).toHaveText(
    "No se puede cerrar todavía: tiene un pago por QR en revisión.",
  );
  await expect(
    refused.getByRole("link", { name: "Ir a Pagos" }),
  ).toHaveAttribute("href", "/dinero/pagos");
  await expect(
    refused.getByRole("button", { name: "Cerrar cuenta" }),
  ).toHaveCount(0);
  await refused.getByRole("button", { name: "Volver" }).click();
  await expect(refused).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(sofia).toHaveCount(0);

  await page.getByRole("button", { name: "Lucía Fernández" }).click();
  const lucia = page.getByRole("dialog", { name: "Lucía Fernández" });
  // UX-018: a panel with no field opens on its heading.
  await expect(
    lucia.getByRole("heading", { name: "Lucía Fernández" }),
  ).toBeFocused();
  await expect(lucia.getByText("5 de 8")).toBeVisible();
  await lucia.getByRole("button", { name: "Cerrar cuenta" }).click();
  const dialog = page.getByRole("alertdialog", {
    name: "¿Cerrar la cuenta de Lucía Fernández?",
  });
  await expect(
    dialog.getByText(
      "Su plan Paquete de 8 clases termina hoy, sin reembolso; pierde las 5 clases que le quedan.",
    ),
  ).toBeVisible();
  await expect(
    dialog.getByText(
      "Se cierra su sesión en todos sus dispositivos y su correo queda libre.",
    ),
  ).toBeVisible();
  await expect(
    dialog.getByText(
      "Se borran su nombre, correo, teléfono y foto. Sus pagos y clases se conservan sin sus datos, para la contabilidad del estudio.",
    ),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Cerrar cuenta" }).click();

  await expect(
    page.getByText("Cuenta de Lucía Fernández cerrada."),
  ).toBeVisible();
  await expect(lucia).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Lucía Fernández" }),
  ).toHaveCount(0);
  await expect(page.getByText("Mostrando 5 de 5 clientas")).toBeVisible();

  // Closed for good: the list stays without her after a reload.
  await page.reload();
  await expect(page.getByText("Mostrando 5 de 5 clientas")).toBeVisible();
  await expect(page.getByText("lucia@example.com")).toHaveCount(0);
});

// AW22 after the closures above (it adds a Client to the count): a Client the Assistant just invited shows
// the «Pendiente de activación» aviso, and «Reenviar enlace» reaches the
// same resend as the Staff app. Her invitation email went out a moment ago,
// so the recipient limit answers with its wait.
test("resends a pending Client's activation link and shows the recipient wait", async ({
  page,
}) => {
  await inviteClient("Daniela Rojas", "daniela.rojas@example.com");
  await signIn(page, "/clientas");

  await page.getByRole("button", { name: "Daniela Rojas" }).click();
  const panel = page.getByRole("dialog", { name: "Daniela Rojas" });
  await expect(panel.getByText("Pendiente de activación")).toBeVisible();
  await expect(panel.getByText(/^El enlace vence el /)).toBeVisible();

  const resend = panel.getByRole("button", { name: "Reenviar enlace" });
  await resend.click();

  await expect(
    panel.getByText(
      "Ya enviamos un correo a esa dirección hace poco. El enlace vigente sigue sirviendo.",
    ),
  ).toBeVisible();
  await expect(
    panel.getByText(/^Podrás reenviarlo en \d+:\d{2}\.$/),
  ).toBeVisible();
  await expect(resend).toBeDisabled();
});

// Walkthrough n.º 2 (RW-clientas-ficha-correo-rebotado): Resend reports
// that her activation email bounced, and her file says so instead of
// «Pendiente de activación», on a laptop and a narrow window alike.
for (const width of [1440, 420]) {
  test(`says a pending Client's email bounced at ${width} px`, async ({
    page,
  }) => {
    const email = `rebote.${width}@ejemplo.con`;
    await inviteClient(`Rebote ${width}`, email);
    await bounceEmail(email);
    await page.setViewportSize({ width, height: 900 });
    await signIn(page, "/clientas");

    await page.getByRole("button", { name: `Rebote ${width}` }).click();
    const panel = page.getByRole("dialog", { name: `Rebote ${width}` });
    await expect(panel.getByText("El correo rebotó")).toBeVisible();
    await expect(
      panel.getByText(
        `No pudimos entregar el correo de activación a ${email}: esa dirección no existe. Confirma el correo con la clienta.`,
      ),
    ).toBeVisible();
    await expect(panel.getByText("Pendiente de activación")).toHaveCount(0);
    await expect(
      panel.getByRole("button", { name: "Reenviar enlace" }),
    ).toHaveCount(0);
    await page.screenshot({
      path: test.info().outputPath(`correo-rebotado-${width}.png`),
    });
  });
}

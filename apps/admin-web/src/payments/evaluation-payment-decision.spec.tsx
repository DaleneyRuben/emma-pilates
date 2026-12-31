import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import {
  paymentPage,
  paymentRow,
  paymentsPath,
  reviewOf,
} from "../test/payment-fixtures";
import { renderAdmin } from "../test/render-admin";
import { signedInHandlers } from "../test/session-handlers";

const evaluation = paymentRow("41", "Sofía Guzmán", {
  kind: "evaluation",
  planName: "Evaluación nutricional",
  planPriceCentavos: 7_000,
  amountDueCentavos: 7_000,
});
const review = { ...reviewOf(evaluation), kind: "evaluation" as const };

// An evaluation creates no Plan, so nothing of hers «empieza» (booking
// ADR-0011).
describe("confirming the payment of an evaluation", () => {
  useMockServer();

  it("speaks of the evaluation, before and after, never of a plan that starts", async () => {
    server.use(
      ...signedInHandlers(),
      http.get(apiUrl(paymentsPath), ({ request }) =>
        new URL(request.url).searchParams.get("pageSize") === "1"
          ? undefined
          : jsonResponse(paymentPage([evaluation])),
      ),
      http.get(apiUrl(`${paymentsPath}/:paymentId`), () =>
        jsonResponse(review),
      ),
      http.post(apiUrl(`${paymentsPath}/${evaluation.id}/confirm`), () =>
        jsonResponse({ ...review, state: "confirmed" }),
      ),
    );
    const { user } = renderAdmin("/dinero/pagos");
    await user.click(
      await screen.findByRole("button", { name: "Sofía Guzmán" }),
    );
    const panel = await screen.findByRole("region", { name: "Sofía Guzmán" });
    await user.click(
      await within(panel).findByRole("button", { name: "Confirmar pago" }),
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: "¿Confirmar el pago de Sofía Guzmán?",
    });

    expect(
      within(dialog).getByText(
        "Verifica que Bs 70 llegó a la cuenta del estudio. Al confirmar, su evaluación queda reservada y le avisamos.",
      ),
    ).toBeVisible();
    await user.click(
      within(dialog).getByRole("button", { name: "Confirmar pago" }),
    );
    expect(
      await screen.findByText(
        "Pago de Sofía Guzmán confirmado: su evaluación quedó reservada.",
      ),
    ).toBeVisible();
  });
});

import { screen, within } from "@testing-library/react";
import { http } from "msw";
import type { AdminClientDetailDto } from "@pilates/api-contracts";
import {
  answerPreview,
  openFile,
  openPause,
  pausesPath,
  reachReview,
} from "../../../test/health-pause-file";
import {
  healthPause,
  noHealthPauses,
} from "../../../test/health-pause-fixtures";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../../test/msw";
import { luciaDetail } from "../../../test/people-fixtures";

// 347: the Administrator and the Coordinator pause a Plan for her health.
describe("giving a health pause", () => {
  useMockServer();

  it("asks for the dates, shows what happens and gives it once", async () => {
    const sent: { body: unknown; key: string | null }[] = [];
    const { user } = await openPause();
    answerPreview();
    server.use(
      http.post(apiUrl(pausesPath), async ({ request }) => {
        sent.push({
          body: await request.json(),
          key: request.headers.get("Idempotency-Key"),
        });
        return jsonResponse(healthPause(2), 201);
      }),
    );
    expect(
      await screen.findByRole("button", { name: "Continuar" }),
    ).toBeDisabled();
    const review = await reachReview(user);
    expect(
      within(review).getByText("El plan vence el mié 30 dic"),
    ).toBeVisible();

    await user.click(
      within(review).getByRole("button", { name: "Dar la pausa" }),
    );

    expect(await screen.findByText("Le avisamos a Lucía.")).toBeVisible();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toEqual({
      body: { startsOn: "2026-11-25", endsOn: "2099-12-31", note: "Reposo" },
      key: expect.stringMatching(/.+/) as string,
    });
  });

  it("goes back to the dates, with what was written, when they are refused", async () => {
    const { user } = await openPause();
    answerPreview();
    server.use(
      http.post(apiUrl(pausesPath), () =>
        problemResponse(409, "health_pause_overlaps", {
          detail: "Ya tiene una pausa en esas fechas.",
        }),
      ),
    );
    const review = await reachReview(user);
    await user.click(
      within(review).getByRole("button", { name: "Dar la pausa" }),
    );

    const dates = await screen.findByRole("alertdialog", {
      name: "Pausa por salud",
    });
    expect(within(dates).getByRole("alert")).toHaveTextContent(
      "Ya tiene una pausa en esas fechas.",
    );
    expect(within(dates).getByLabelText("Nota (opcional)")).toHaveValue(
      "Reposo",
    );
  });

  it("stays in the review when saving fails", async () => {
    const { user } = await openPause();
    answerPreview();
    server.use(
      http.post(apiUrl(pausesPath), () =>
        problemResponse(500, "internal_error"),
      ),
    );
    const review = await reachReview(user);
    await user.click(
      within(review).getByRole("button", { name: "Dar la pausa" }),
    );
    expect(await within(review).findByRole("alert")).toHaveTextContent(
      "No pudimos guardar la pausa.",
    );
  });

  it("takes the Administrator to the payment to regularize", async () => {
    const { dialog } = await openPause({
      health: { ...noHealthPauses, blocker: "health_pause_payment_observed" },
    });
    expect(
      await within(dialog).findByText(
        "Hay un pago por regularizar. Resuélvelo primero.",
      ),
    ).toBeVisible();
    expect(
      within(dialog).getByRole("link", { name: "Ver el pago" }),
    ).toBeVisible();
    expect(
      within(dialog).queryByRole("button", { name: "Continuar" }),
    ).not.toBeInTheDocument();
  });

  it("gives the Coordinator the pause but never the payment", async () => {
    const { dialog } = await openPause({
      coordinator: true,
      health: { ...noHealthPauses, blocker: "health_pause_payment_observed" },
    });
    expect(
      await within(dialog).findByText(
        "Hay un pago por regularizar. Lo resuelve la administradora.",
      ),
    ).toBeVisible();
    expect(within(dialog).queryByRole("link")).not.toBeInTheDocument();
  });

  it("offers to try again when her classes do not load", async () => {
    let failing = true;
    const { user, dialog } = await openPause({
      health: () =>
        failing
          ? problemResponse(500, "internal_error")
          : jsonResponse(noHealthPauses),
    });
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "No pudimos cargar sus clases.",
    );
    failing = false;
    await user.click(
      within(dialog).getByRole("button", { name: "Reintentar" }),
    );
    expect(
      await screen.findByLabelText("Primer día en pausa"),
    ).toBeInTheDocument();
  });

  it("is not offered to someone who never had a plan", async () => {
    const { panel } = await openFile({
      detail: {
        ...luciaDetail,
        subscription: { status: "none", subscription: null },
      } as AdminClientDetailDto,
    });
    expect(
      within(panel).queryByRole("button", { name: "Pausa por salud" }),
    ).not.toBeInTheDocument();
  });
});

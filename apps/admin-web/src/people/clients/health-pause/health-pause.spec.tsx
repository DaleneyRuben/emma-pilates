import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import type {
  AdminClientDetailDto,
  ClientHealthPausesDto,
} from "@pilates/api-contracts";
import {
  grantPreview,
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
import {
  acquisitionHandler,
  clientPage,
  clientsPath,
  lucia,
  luciaDetail,
} from "../../../test/people-fixtures";
import { renderAdmin } from "../../../test/render-admin";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../../../test/session-handlers";

const pausesPath = `${clientsPath}/:clientId/health-pauses`;
const pausePath = "/api/v1/administrator/health-pauses/:pauseId";

const openFile = async ({
  health = noHealthPauses,
  detail = luciaDetail,
  coordinator = false,
}: {
  health?: ClientHealthPausesDto | (() => Response);
  detail?: AdminClientDetailDto;
  coordinator?: boolean;
} = {}) => {
  server.use(
    http.get(apiUrl(clientsPath), () =>
      jsonResponse(clientPage([{ ...lucia, planPause: detail.planPause }])),
    ),
    http.get(apiUrl(`${clientsPath}/:clientId`), () => jsonResponse(detail)),
    http.get(apiUrl(pausesPath), () =>
      typeof health === "function" ? health() : jsonResponse(health),
    ),
    acquisitionHandler(),
    ...(coordinator ? coordinatorHandlers() : signedInHandlers()),
  );
  const { user } = renderAdmin("/clientas");
  await user.click(await screen.findByRole("button", { name: lucia.name }));
  const panel = await screen.findByRole("region", { name: lucia.name });
  await within(panel).findByText("Acciones");
  return { user, panel };
};

const openPause = async (options?: Parameters<typeof openFile>[0]) => {
  const { user, panel } = await openFile(options);
  await user.click(
    await within(panel).findByRole("button", { name: "Pausa por salud" }),
  );
  const dialog = await screen.findByRole("alertdialog", {
    name: "Pausa por salud",
  });
  return { user, panel, dialog };
};

const answerPreview = (body = grantPreview) =>
  server.use(
    http.post(apiUrl(`${pausesPath}/preview`), () => jsonResponse(body)),
  );

type User = Awaited<ReturnType<typeof openFile>>["user"];

const reachReview = async (user: User) => {
  await user.type(
    await screen.findByLabelText("Primer día en pausa"),
    "25/11/2026",
  );
  await user.type(screen.getByLabelText("Último día en pausa"), "31/12/2099");
  await user.type(screen.getByLabelText("Nota (opcional)"), "Reposo");
  await user.click(screen.getByRole("button", { name: "Continuar" }));
  return screen.findByRole("alertdialog", { name: "Revisa la pausa" });
};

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

describe("a health pause in the Client's file", () => {
  useMockServer();

  const pausedFile = (daysAgo: number, extra = {}) => {
    const pause = healthPause(daysAgo, extra);
    const { startsOn, endsOn } = pause;
    return openFile({
      health: { ...noHealthPauses, pauses: [pause] },
      detail: {
        ...luciaDetail,
        planPause: { running: daysAgo >= 0, startsOn, endsOn },
      },
    });
  };

  it("shows it once, with its private note, and no second pause", async () => {
    const { panel } = await pausedFile(3);

    expect(
      await within(panel).findByRole("heading", { name: "Pausa por salud" }),
    ).toBeVisible();
    expect(
      within(panel).getByText(
        "Operación de rodilla. Reposo de cuatro semanas.",
      ),
    ).toBeVisible();
    expect(
      within(panel).getByText("mié 30 dic (antes vie 4 dic)"),
    ).toBeVisible();
    expect(within(panel).getByText("Ana Méndez · vie 27 nov")).toBeVisible();
    expect(within(panel).queryByText(/Vence ahora el/)).not.toBeInTheDocument();
    expect(
      within(panel).queryByRole("button", { name: "Pausa por salud" }),
    ).not.toBeInTheDocument();
  });

  it("changes it with its version, and erases the note", async () => {
    let sent: unknown;
    const { user, panel } = await pausedFile(3);
    server.use(
      http.post(apiUrl(`${pausePath}/preview`), () =>
        jsonResponse({ ...grantPreview, action: "change" }),
      ),
      http.put(apiUrl(pausePath), async ({ request }) => {
        sent = await request.json();
        return jsonResponse(healthPause(3));
      }),
    );
    await user.click(
      await within(panel).findByRole("button", { name: "Cambiar pausa" }),
    );
    const note = await screen.findByLabelText("Nota (opcional)");
    expect(note).toHaveValue("Operación de rodilla. Reposo de cuatro semanas.");
    await user.clear(note);
    await user.click(screen.getByRole("button", { name: "Continuar" }));
    await user.click(
      await screen.findByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() => expect(sent).toMatchObject({ version: 2, note: null }));
  });

  it("keeps the first day when only the Administrator may move it", async () => {
    const { user, panel } = await pausedFile(12, { canChangeFirstDay: false });
    await user.click(
      await within(panel).findByRole("button", { name: "Cambiar pausa" }),
    );
    expect(
      await screen.findByText("Lo cambia la administradora."),
    ).toBeVisible();
    expect(
      screen.queryByLabelText("Primer día en pausa"),
    ).not.toBeInTheDocument();
  });

  it("ends the one that runs, after saying what happens", async () => {
    let sent: unknown;
    const { user, panel } = await pausedFile(3);
    server.use(
      http.post(apiUrl(`${pausePath}/preview`), () =>
        jsonResponse({ ...grantPreview, action: "end" }),
      ),
      http.post(apiUrl(`${pausePath}/end`), async ({ request }) => {
        sent = await request.json();
        return jsonResponse(healthPause(3));
      }),
    );
    await user.click(
      await within(panel).findByRole("button", { name: "Terminar pausa" }),
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: "¿Terminar la pausa hoy?",
    });
    expect(
      await within(dialog).findByText("Lucía puede reservar desde hoy."),
    ).toBeVisible();
    expect(sent).toBeUndefined();
    await user.click(
      within(dialog).getByRole("button", { name: "Terminar pausa" }),
    );
    await waitFor(() => expect(sent).toEqual({ version: 2 }));
  });

  it("removes one still to start", async () => {
    const { panel } = await pausedFile(-3);
    expect(
      await within(panel).findByRole("button", { name: "Quitar pausa" }),
    ).toBeVisible();
    expect(within(panel).getByText("Empieza")).toBeVisible();
    expect(within(panel).getByText("Plan actual")).toBeVisible();
  });
});

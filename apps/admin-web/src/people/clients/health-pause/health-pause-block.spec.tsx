import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import type { AdminClientDetailDto } from "@pilates/api-contracts";
import {
  answerPreview,
  openFile,
  openPause,
  pausePath,
  pausesPath,
  reachReview,
} from "../../../test/health-pause-file";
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
import { luciaDetail } from "../../../test/people-fixtures";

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

  it("never takes it for a 15-day pause while its kind is unknown", async () => {
    const pause = healthPause(3);
    let failing = true;
    const { user, panel } = await openFile({
      health: () =>
        failing
          ? problemResponse(500, "internal_error")
          : jsonResponse({ ...noHealthPauses, pauses: [pause] }),
      detail: {
        ...luciaDetail,
        planPause: {
          running: true,
          startsOn: pause.startsOn,
          endsOn: pause.endsOn,
        },
      },
    });
    const failed = await within(panel).findByText(/No pudimos cargar su pausa/);
    expect(failed).toBeVisible();
    expect(within(panel).queryByText(/Vence ahora el/)).not.toBeInTheDocument();
    expect(
      within(panel).queryByRole("button", { name: "Pausa por salud" }),
    ).not.toBeInTheDocument();
    failing = false;
    await user.click(within(panel).getByRole("button", { name: "Reintentar" }));
    expect(
      await within(panel).findByRole("heading", { name: "Pausa por salud" }),
    ).toBeVisible();
  });

  it("says why, over the new days, when a colleague changed it first", async () => {
    let version = 2;
    const pauses = () => ({
      ...noHealthPauses,
      pauses: [healthPause(3, { version, note: `Nota ${version}` })],
    });
    const { user, panel } = await openFile({
      health: () => jsonResponse(pauses()),
    });
    server.use(
      http.post(apiUrl(`${pausePath}/preview`), () =>
        jsonResponse({ ...grantPreview, action: "change" }),
      ),
      http.put(apiUrl(pausePath), () => {
        version = 3;
        return problemResponse(409, "health_pause_changed", {
          detail: "Otra persona cambió esta pausa. Mírala de nuevo.",
        });
      }),
    );
    await user.click(
      await within(panel).findByRole("button", { name: "Cambiar pausa" }),
    );
    await user.click(await screen.findByRole("button", { name: "Continuar" }));
    await user.click(
      await screen.findByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() =>
      expect(screen.getByLabelText("Nota (opcional)")).toHaveValue("Nota 3"),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Otra persona cambió esta pausa. Mírala de nuevo.",
    );
  });

  it("keeps the refusal on screen when a colleague gave one first", async () => {
    let given = false;
    const { user } = await openPause({
      health: () =>
        jsonResponse({
          ...noHealthPauses,
          pauses: given ? [healthPause(3)] : [],
        }),
    });
    answerPreview();
    server.use(
      http.post(apiUrl(pausesPath), () => {
        given = true;
        return problemResponse(409, "health_pause_overlaps", {
          detail: "Ya tiene una pausa en esas fechas.",
        });
      }),
    );
    const review = await reachReview(user);
    await user.click(
      within(review).getByRole("button", { name: "Dar la pausa" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ya tiene una pausa en esas fechas.",
    );
    expect(screen.getByLabelText("Nota (opcional)")).toHaveValue("Reposo");

    // Closing it brings the file up to date.
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(
      await screen.findByRole("button", { name: "Cambiar pausa" }),
    ).toBeVisible();
  });

  it("tells both kinds apart when she has the two", async () => {
    const pause = healthPause(3);
    const { panel } = await openFile({
      health: { ...noHealthPauses, pauses: [pause] },
      detail: {
        ...luciaDetail,
        planPause: {
          running: true,
          startsOn: pause.startsOn,
          endsOn: pause.endsOn,
        },
        subscription: {
          ...luciaDetail.subscription,
          freeze: {
            id: "f0000000-0000-5000-8000-000000000001",
            state: "approved",
            startsOn: "2099-01-05",
            endsOn: "2099-01-07",
          },
        } as AdminClientDetailDto["subscription"],
      },
    });
    await waitFor(() =>
      expect(
        within(panel)
          .getAllByRole("status")
          .map((notice) => notice.textContent),
      ).toContainEqual(expect.stringMatching(/^En pausa del .*7 ene/)),
    );
  });

  it("keeps the question open when ending it fails, and ends it on retry", async () => {
    let fails = true;
    const { user, panel } = await pausedFile(3);
    server.use(
      http.post(apiUrl(`${pausePath}/preview`), () =>
        jsonResponse({ ...grantPreview, action: "end" }),
      ),
      http.post(apiUrl(`${pausePath}/end`), () =>
        fails
          ? problemResponse(500, "unexpected_error")
          : jsonResponse(healthPause(3)),
      ),
    );
    await user.click(
      await within(panel).findByRole("button", { name: "Terminar pausa" }),
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: "¿Terminar la pausa hoy?",
    });
    const confirm = await within(dialog).findByRole("button", {
      name: "Terminar pausa",
    });
    await user.click(confirm);
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "No pudimos terminar la pausa.",
    );
    fails = false;
    await user.click(confirm);
    expect(await screen.findByText("Le avisamos a Lucía.")).toBeVisible();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("removes it, tells her again, and says a refusal in the question", async () => {
    let refused = true;
    const { user, panel } = await pausedFile(-3);
    server.use(
      http.post(apiUrl(`${pausePath}/preview`), () =>
        jsonResponse({ ...grantPreview, action: "remove" }),
      ),
      http.post(apiUrl(`${pausePath}/end`), () =>
        refused
          ? problemResponse(409, "health_pause_already_ended", {
              detail: "Esta pausa ya terminó.",
            })
          : jsonResponse(healthPause(-3)),
      ),
    );
    await user.click(
      await within(panel).findByRole("button", { name: "Quitar pausa" }),
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: "¿Quitar la pausa?",
    });
    await user.click(
      await within(dialog).findByRole("button", { name: "Quitar pausa" }),
    );
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Esta pausa ya terminó.",
    );
    refused = false;
    await user.click(
      within(dialog).getByRole("button", { name: "Quitar pausa" }),
    );
    expect(await screen.findByText("Le avisamos a Lucía.")).toBeVisible();
  });
});

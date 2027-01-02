import { fireEvent, waitFor, within } from "@testing-library/react-native";
import type { HealthPauseDto, HealthPausePreviewDto } from "@pilates/api-contracts";

import { jsonResponse } from "../test-support";
import { activePause, grantPreview } from "./health-pause-fixtures";
import {
  bodiesTo,
  openAndrea,
  pausedOverview,
  pausesOf,
  pausesPath,
  pickDay,
  useBoardDay,
} from "./health-pause-test-support";

jest.setTimeout(30_000);

const own = "/api/v1/administrator/health-pauses/pause-1";
const file = "/api/v1/assistant/clients/client-andrea";

const endPreview: HealthPausePreviewDto = {
  ...grantPreview,
  action: "end",
  endsOn: "2026-11-26",
  days: 10,
  plan: { ...grantPreview.plan, endsOn: "2027-01-14", endsOnAfter: "2026-12-21" },
  returnedClasses: [],
  cancelledBookings: [],
  cancelledBookingsNotRestored: 1,
};

const paused = (pause: Partial<HealthPauseDto> = {}) => ({
  [file]: () =>
    jsonResponse(
      pausedOverview({
        startsOn: pause.startsOn ?? activePause.startsOn,
        endsOn: pause.endsOn ?? activePause.endsOn,
      }),
    ),
  [pausesPath]: () => jsonResponse(pausesOf([{ ...activePause, ...pause }])),
});

async function openDetail(
  role: "administrator" | "coordinator",
  pause: Partial<HealthPauseDto> = {},
  extra = {},
) {
  const opened = await openAndrea(role, { ...paused(pause), ...extra });
  await fireEvent.press(await opened.screen.findByTestId("client-freeze-row"));
  await waitFor(() =>
    expect(opened.screen.getByRole("header", { name: "Pausa por salud" })).toBeOnTheScreen(),
  );
  return opened;
}

// Follow-up 347 §5: E-C21 to E-C23.
describe("a health pause already given", () => {
  useBoardDay();

  it("reads its days, its plan, who gave it and the note (E-C21)", async () => {
    const { screen } = await openDetail("coordinator");

    const hero = within(await screen.findByTestId("health-pause-hero"));
    expect(hero.getByText("Del mar 17 nov al dom 20 dic · 34 días")).toBeOnTheScreen();
    const facts = within(screen.getByTestId("health-pause-facts"));
    expect(facts.getByText("jue 14 ene (antes vie 11 dic)")).toBeOnTheScreen();
    expect(facts.getByText("Ana Méndez · vie 27 nov")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Nota" })).toBeOnTheScreen();
    expect(screen.getByText("Operación de rodilla. Reposo de cuatro semanas.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cambiar pausa" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Terminar pausa" })).toBeOnTheScreen();
  });

  it("leaves the note out when there is none", async () => {
    const { screen } = await openDetail("coordinator", { note: null });
    await screen.findByTestId("health-pause-facts");
    expect(screen.queryByText("Nota")).toBeNull();
  });

  it("ends it today after saying what that does (E-C23)", async () => {
    const { fetcher, screen } = await openDetail(
      "coordinator",
      {},
      {
        [`${own}/preview`]: () => jsonResponse(endPreview),
        [`POST ${own}/end`]: () => jsonResponse({ id: "pause-1" }),
      },
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Terminar pausa" }));

    const sheet = within(await screen.findByTestId("health-pause-end"));
    expect(bodiesTo(fetcher, "POST", `${own}/preview`)).toEqual([{ end: true }]);
    expect(sheet.getByText("¿Terminar la pausa hoy?")).toBeOnTheScreen();
    expect(sheet.getByText("Andrea puede reservar desde hoy.")).toBeOnTheScreen();
    expect(sheet.getByText("El plan vence el lun 21 dic")).toBeOnTheScreen();
    expect(sheet.getByText("Con la pausa completa, el jue 14 ene")).toBeOnTheScreen();
    expect(sheet.getByText("La reserva cancelada no se repone")).toBeOnTheScreen();
    expect(sheet.getByText("La clase sigue en su plan")).toBeOnTheScreen();

    await fireEvent.press(sheet.getByRole("button", { name: "Sí, terminar pausa" }));
    await waitFor(() => expect(screen.getByText("Le avisamos a Andrea.")).toBeOnTheScreen());
    expect(bodiesTo(fetcher, "POST", `${own}/end`)).toEqual([{ version: 1 }]);
    expect(screen.getByTestId("client-overview-rows")).toBeOnTheScreen();
  });

  it("stays on the sheet when it cannot be ended (E-C23b)", async () => {
    const { screen } = await openDetail(
      "coordinator",
      {},
      {
        [`${own}/preview`]: () => jsonResponse(endPreview),
        [`POST ${own}/end`]: () => jsonResponse({}, 500),
      },
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Terminar pausa" }));
    const sheet = within(await screen.findByTestId("health-pause-end"));
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, terminar pausa" }));

    expect(await screen.findByText("No pudimos terminar la pausa.")).toBeOnTheScreen();
    expect(sheet.getByRole("button", { name: "Sí, terminar pausa" })).toBeEnabled();
  });

  it("removes one that has not started (E-C21a, E-C23a)", async () => {
    const { screen } = await openDetail(
      "administrator",
      { endsOn: "2026-12-20", startsOn: "2026-12-07", state: "scheduled" },
      {
        [`${own}/preview`]: () =>
          jsonResponse({
            ...endPreview,
            action: "remove",
            cancelledBookingsNotRestored: 0,
            plan: { ...endPreview.plan, endsOn: "2026-12-25", endsOnAfter: "2026-12-11" },
          }),
      },
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Quitar pausa" }));

    const sheet = within(await screen.findByTestId("health-pause-end"));
    expect(sheet.getByText("¿Quitar la pausa?")).toBeOnTheScreen();
    expect(sheet.getByText("Todavía no empezó. Su plan queda como antes.")).toBeOnTheScreen();
    expect(sheet.getByText("Con la pausa, el vie 25 dic")).toBeOnTheScreen();
    expect(sheet.queryByText("La reserva cancelada no se repone")).toBeNull();
  });

  it("changes its days after a review (E-C22, E-C22a)", async () => {
    const { fetcher, screen } = await openDetail(
      "coordinator",
      { version: 3 },
      {
        [`${own}/preview`]: () =>
          jsonResponse({
            ...endPreview,
            action: "change",
            cancelledBookingsNotRestored: 0,
            days: 46,
            endsOn: "2027-01-01",
            plan: { ...endPreview.plan, endsOnAfter: "2027-01-26" },
          }),
        [`PUT ${own}`]: () => jsonResponse({ id: "pause-1" }),
      },
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Cambiar pausa" }));
    await waitFor(() =>
      expect(screen.getByRole("header", { name: "Cambiar pausa" })).toBeOnTheScreen(),
    );
    expect(await screen.findByLabelText("Nota (opcional)")).toHaveDisplayValue(
      "Operación de rodilla. Reposo de cuatro semanas.",
    );

    // The sheet opens on the month of the day it has.
    await pickDay(screen, /Último día en pausa/, "vie 1 de enero", 1);
    await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
    await waitFor(() =>
      expect(screen.getByRole("header", { name: "Revisa los cambios" })).toBeOnTheScreen(),
    );
    expect(screen.getByText("Antes, el jue 14 ene")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(screen.getByText("Le avisamos a Andrea.")).toBeOnTheScreen());
    expect(bodiesTo(fetcher, "PUT", own)).toEqual([
      {
        endsOn: "2027-01-01",
        note: "Operación de rodilla. Reposo de cuatro semanas.",
        startsOn: "2026-11-17",
        version: 3,
      },
    ]);
  });

  it("fixes the first day the coordinator may not move (E-C22e)", async () => {
    const { screen } = await openDetail("coordinator", { canChangeFirstDay: false });
    await fireEvent.press(await screen.findByRole("button", { name: "Cambiar pausa" }));

    expect(await screen.findByText("Lo cambia la administradora")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /Primer día en pausa/ })).toBeNull();
  });

  it("says a pause with an observed payment may only be shortened (E-C22g)", async () => {
    const { screen } = await openDetail(
      "coordinator",
      {},
      {
        [`${own}/preview`]: () =>
          jsonResponse({ code: "health_pause_payment_observed", detail: "…" }, 409),
      },
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Cambiar pausa" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Continuar" }));
    expect(
      await screen.findByText(
        "Hay un pago por regularizar. Puedes acortar la pausa, no alargarla.",
      ),
    ).toBeOnTheScreen();
  });

  // Another person changed it meanwhile: her form never sends old values as the new version.
  it("starts from what is saved when someone else changed it", async () => {
    let saved: HealthPauseDto = { ...activePause, version: 1 };
    const { fetcher, screen } = await openDetail(
      "coordinator",
      {},
      {
        [pausesPath]: () => jsonResponse(pausesOf([saved])),
        [`${own}/preview`]: () => jsonResponse({ ...endPreview, action: "change" }),
        [`PUT ${own}`]: () => jsonResponse({ id: "pause-1" }),
      },
    );
    await screen.findByRole("button", { name: "Cambiar pausa" });
    saved = { ...saved, endsOn: "2026-12-27", note: "Tres semanas más.", version: 2 };
    await fireEvent.press(screen.getByRole("button", { name: "Cambiar pausa" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Nota (opcional)")).toHaveDisplayValue("Tres semanas más."),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Guardar cambios" }));

    await waitFor(() =>
      expect(bodiesTo(fetcher, "PUT", own)).toEqual([
        {
          endsOn: "2026-12-27",
          note: "Tres semanas más.",
          startsOn: activePause.startsOn,
          version: 2,
        },
      ]),
    );
  });

  it("closes the sheet when what it said no longer holds", async () => {
    const changed = "Esta pausa cambió. Mírala de nuevo.";
    const { screen } = await openDetail(
      "coordinator",
      {},
      {
        [`${own}/preview`]: () => jsonResponse(endPreview),
        [`POST ${own}/end`]: () =>
          jsonResponse({ code: "health_pause_changed", detail: changed }, 409),
      },
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Terminar pausa" }));
    const sheet = within(await screen.findByTestId("health-pause-end"));
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, terminar pausa" }));

    expect(await screen.findByText(changed)).toBeOnTheScreen();
    expect(screen.queryByTestId("health-pause-end")).toBeNull();
  });

  it("keeps what she wrote when reading the pause again fails", async () => {
    let status = 200;
    const { screen } = await openDetail(
      "coordinator",
      {},
      {
        [pausesPath]: () =>
          status === 200 ? jsonResponse(pausesOf([activePause])) : jsonResponse({}, status),
        [`${own}/preview`]: () => jsonResponse({ ...endPreview, action: "change" }),
        [`PUT ${own}`]: () => jsonResponse({}, 500),
      },
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Cambiar pausa" }));
    await fireEvent.changeText(await screen.findByLabelText("Nota (opcional)"), "Otra nota.");
    await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
    status = 500;
    await fireEvent.press(await screen.findByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByText("No pudimos guardar la pausa.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Pausa por salud" }));

    expect(await screen.findByLabelText("Nota (opcional)")).toHaveDisplayValue("Otra nota.");
  });
});

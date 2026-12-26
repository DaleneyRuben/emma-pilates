import { fireEvent, waitFor, within } from "@testing-library/react-native";
import { ScrollView } from "react-native";

import { jsonResponse } from "../test-support";
import { actionsShown, typeOverActions } from "../ui/keyboard-test-support";
import { grantPreview, noPauses } from "./health-pause-fixtures";
import {
  bodiesTo,
  idempotencyKeys,
  openPauseForm,
  pausesPath,
  pickDay,
  type Screen,
  useBoardDay,
} from "./health-pause-test-support";

jest.setTimeout(30_000);

const firstDay = /Primer día en pausa/;
const lastDay = /Último día en pausa/;
const preview = { [`${pausesPath}/preview`]: () => jsonResponse(grantPreview) };

const fillDates = async (screen: Screen) => {
  await pickDay(screen, firstDay, "mar 17 de noviembre");
  await pickDay(screen, lastDay, "dom 20 de diciembre", 1);
};
const review = async (screen: Screen) => {
  await fillDates(screen);
  await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
  await waitFor(() =>
    expect(screen.getByRole("header", { name: "Revisa la pausa" })).toBeOnTheScreen(),
  );
};

// Follow-up 347 §2–§4: E-C18 to E-C20, on a phone.
describe("Pausa por salud, giving one", () => {
  useBoardDay();

  it("asks for both days before it goes on (E-C18)", async () => {
    const { screen } = await openPauseForm("coordinator");

    const next = await screen.findByRole("button", { name: "Continuar" });
    expect(next).toBeDisabled();
    expect(within(next).getByText("Elige las fechas")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Primer día en pausa, Elegir" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Último día en pausa, Elegir" })).toBeOnTheScreen();
    expect(screen.getByText("Solo la ven administración y coordinación.")).toBeOnTheScreen();
    expect(screen.getByText("0/500")).toBeOnTheScreen();
  });

  it("shows «Continuar» over the keyboard while the note is written (5-09)", async () => {
    const { screen } = await openPauseForm("coordinator");

    const form = await screen.findByTestId("health-pause-form-scroll");
    expect(await typeOverActions(form, "health-pause-actions")).toBe(actionsShown);
    jest.restoreAllMocks();
  });

  it("strikes the days up to her last class and says which one it was (E-C18a)", async () => {
    const { screen } = await openPauseForm("coordinator");

    await fireEvent.press(await screen.findByRole("button", { name: firstDay }));
    const sheet = within(await screen.findByTestId("health-pause-calendar"));
    expect(sheet.getByRole("header", { name: "Noviembre 2026" })).toBeOnTheScreen();
    expect(
      sheet.getByRole("button", { name: "lun 16 de noviembre, no disponible" }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Vino por última vez el lun 16 nov.")).toBeOnTheScreen();
    // Nothing is chosen for her.
    expect(screen.getByRole("button", { name: "Usar esta fecha" })).toBeDisabled();

    await fireEvent.press(
      sheet.getByRole("button", { name: "lun 16 de noviembre, no disponible" }),
    );
    expect(screen.getByRole("button", { name: "Usar esta fecha" })).toBeDisabled();
  });

  it("tells the coordinator who may start one before her sixty days (E-C18d)", async () => {
    const { screen } = await openPauseForm("coordinator", {
      [pausesPath]: () =>
        jsonResponse({
          ...noPauses,
          earliestStartsOn: "2026-09-28",
          lastAttendedOn: "2026-09-10",
        }),
    });

    await fireEvent.press(await screen.findByRole("button", { name: firstDay }));
    const sheet = within(await screen.findByTestId("health-pause-calendar"));
    await fireEvent.press(sheet.getByRole("button", { name: "Mes anterior" }));
    await fireEvent.press(sheet.getByRole("button", { name: "Mes anterior" }));
    await fireEvent.press(
      sheet.getByRole("button", { name: "vie 11 de septiembre, no disponible" }),
    );
    expect(
      screen.getByText("Antes del lun 28 sept, solo la administradora puede empezarla."),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Usar esta fecha" })).toBeDisabled();
  });

  it("says from when she can book as the last day is chosen (E-C18b, E-C18c)", async () => {
    const { screen } = await openPauseForm("coordinator");
    await pickDay(screen, firstDay, "mar 17 de noviembre");

    await fireEvent.press(screen.getByRole("button", { name: lastDay }));
    const sheet = within(await screen.findByTestId("health-pause-calendar"));
    // A pause that is over is not given: the last day is yesterday at the earliest.
    expect(
      sheet.getByRole("button", { name: "mié 25 de noviembre, no disponible" }),
    ).toBeOnTheScreen();
    expect(sheet.getByRole("button", { name: "jue 26 de noviembre" })).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Mes siguiente" }));
    await fireEvent.press(sheet.getByRole("button", { name: "dom 20 de diciembre" }));
    expect(screen.getByText("Puede reservar desde el lun 21 dic.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Usar esta fecha" }));

    await waitFor(() =>
      expect(
        screen.getByRole("button", {
          name: "Último día en pausa, dom 20 dic, Puede reservar desde el lun 21 dic, Cambiar",
        }),
      ).toBeOnTheScreen(),
    );
    expect(screen.getByRole("button", { name: "Continuar" })).toBeEnabled();
  });

  it("shows what will happen before giving it (E-C19)", async () => {
    const { fetcher, screen } = await openPauseForm("coordinator", preview);
    await review(screen);

    expect(bodiesTo(fetcher, "POST", `${pausesPath}/preview`)).toEqual([
      { endsOn: "2026-12-20", startsOn: "2026-11-17" },
    ]);
    const hero = within(screen.getByTestId("health-pause-hero"));
    expect(hero.getByText("Andrea Rocha")).toBeOnTheScreen();
    expect(hero.getByText("Del mar 17 nov al dom 20 dic · 34 días")).toBeOnTheScreen();
    expect(hero.getByText("Puede reservar desde el lun 21 dic")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Qué va a pasar" })).toBeOnTheScreen();
    const rows = within(screen.getByTestId("health-pause-effects"));
    expect(rows.getByText("El plan vence el jue 14 ene")).toBeOnTheScreen();
    expect(rows.getByText("Antes, el vie 11 dic")).toBeOnTheScreen();
    expect(rows.getByText("mié 18 nov · 18:00 · Faltó")).toBeOnTheScreen();
    expect(rows.getByText("Sin decir el motivo")).toBeOnTheScreen();
  });

  it("gives it with its note and says on the file that she was told (E-C20)", async () => {
    const { fetcher, screen } = await openPauseForm("coordinator", {
      ...preview,
      [`POST ${pausesPath}`]: () => jsonResponse({ id: "pause-1" }, 201),
    });
    await fireEvent.changeText(
      await screen.findByLabelText("Nota (opcional)"),
      "  Operación de rodilla.  ",
    );
    expect(screen.getByText("25/500")).toBeOnTheScreen();
    await review(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Dar la pausa" }));

    await waitFor(() => expect(screen.getByText("Le avisamos a Andrea.")).toBeOnTheScreen());
    expect(screen.getByTestId("client-overview-rows")).toBeOnTheScreen();
    expect(bodiesTo(fetcher, "POST", pausesPath)).toEqual([
      { endsOn: "2026-12-20", note: "Operación de rodilla.", startsOn: "2026-11-17" },
    ]);
  });

  it("says nothing of a notice she does not get", async () => {
    const { screen } = await openPauseForm("coordinator", {
      [`${pausesPath}/preview`]: () => jsonResponse({ ...grantPreview, notifiesClient: false }),
      [`POST ${pausesPath}`]: () => jsonResponse({ id: "pause-1" }, 201),
    });
    await review(screen);
    expect(screen.queryByText("Le avisamos a Andrea")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Dar la pausa" }));

    await waitFor(() => expect(screen.getByTestId("client-overview-rows")).toBeOnTheScreen());
    expect(screen.queryByText("Le avisamos a Andrea.")).toBeNull();
  });

  // Pauses round (E-C20): the file came back where she had left it, with the
  // new «En pausa» out of sight above. With or without a notice to her.
  it.each([true, false])("returns to the top of the file (told: %s)", async (notifiesClient) => {
    const scrollTo = jest
      .spyOn(ScrollView.prototype as { scrollTo: (to: object) => void }, "scrollTo")
      .mockImplementation(() => undefined);
    const { screen } = await openPauseForm("coordinator", {
      [`${pausesPath}/preview`]: () => jsonResponse({ ...grantPreview, notifiesClient }),
      [`POST ${pausesPath}`]: () => jsonResponse({ id: "pause-1" }, 201),
    });
    await review(screen);
    scrollTo.mockClear();
    await fireEvent.press(screen.getByRole("button", { name: "Dar la pausa" }));

    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ animated: false, y: 0 }));
    expect(scrollTo).toHaveBeenCalledTimes(1);
    scrollTo.mockRestore();
  });

  it("sends the same pause again after a failure (E-C19e)", async () => {
    let failing = true;
    const { fetcher, screen } = await openPauseForm("coordinator", {
      ...preview,
      [`POST ${pausesPath}`]: () =>
        failing ? jsonResponse({}, 500) : jsonResponse({ id: "pause-1" }, 201),
    });
    await review(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Dar la pausa" }));
    await waitFor(() => expect(screen.getByText("No pudimos guardar la pausa.")).toBeOnTheScreen());

    failing = false;
    await fireEvent.press(screen.getByRole("button", { name: "Dar la pausa" }));
    await waitFor(() => expect(screen.getByText("Le avisamos a Andrea.")).toBeOnTheScreen());
    const keys = idempotencyKeys(fetcher, pausesPath);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(keys[1]).toBe(keys[0]);
  });

  it("goes back to the dates, as she left them, when they no longer hold (E-C19f)", async () => {
    const { screen } = await openPauseForm("coordinator", {
      ...preview,
      [`POST ${pausesPath}`]: () =>
        jsonResponse(
          {
            code: "health_pause_attended",
            detail: "Vino a clase el lun 23 nov. Elige otro primer día.",
          },
          409,
        ),
    });
    await review(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Dar la pausa" }));
    await waitFor(() =>
      expect(
        screen.getByText("Vino a clase el lun 23 nov. Elige otro primer día."),
      ).toBeOnTheScreen(),
    );
    expect(screen.queryByRole("button", { name: "Dar la pausa" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Cambiar las fechas" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Primer día en pausa, mar 17 nov, Cambiar" }),
      ).toBeOnTheScreen(),
    );
  });

  it("says on the dates why they cannot be reviewed", async () => {
    const { screen } = await openPauseForm("coordinator", {
      [`${pausesPath}/preview`]: () =>
        jsonResponse({ code: "health_pause_no_plan", detail: "No tiene un plan ese día." }, 409),
    });
    await fillDates(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
    await waitFor(() => expect(screen.getByText("No tiene un plan ese día.")).toBeOnTheScreen());
    expect(screen.getByRole("header", { name: "Pausa por salud" })).toBeOnTheScreen();
  });
});

// E-C17b to E-C17f: when no pause can be given, and while her classes load.
describe("Pausa por salud, when it cannot be given", () => {
  useBoardDay();

  const blocked = (blocker: string, observedPaymentId: string | null = null) => ({
    [pausesPath]: () => jsonResponse({ ...noPauses, blocker, observedPaymentId }),
  });

  it.each([
    ["health_pause_no_classes_left", "No le quedan clases en este plan."],
    [
      "health_pause_payment_observed",
      "Hay un pago por regularizar. Lo resuelve la administradora.",
    ],
    ["health_pause_no_plan", "No tiene un plan pagado."],
  ])("tells the coordinator why: %s", async (blocker, text) => {
    const { screen } = await openPauseForm("coordinator", blocked(blocker));

    expect(await screen.findByText(text)).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Continuar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ver el pago" })).toBeNull();
  });

  it("takes the administrator to the payment (E-C17d)", async () => {
    const { fetcher, screen } = await openPauseForm(
      "administrator",
      blocked("health_pause_payment_observed", "payment-9"),
    );

    expect(
      await screen.findByText("Hay un pago por regularizar. Resuélvelo primero."),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Ver el pago" }));
    await waitFor(() =>
      expect((fetcher.mock.calls as [string][]).some(([url]) => url.includes("payment-9"))).toBe(
        true,
      ),
    );
  });

  it("tries again after a failure (E-C17f)", async () => {
    let failing = true;
    const { screen } = await openPauseForm("coordinator", {
      [pausesPath]: () => (failing ? jsonResponse({}, 500) : jsonResponse(noPauses)),
    });

    expect(await screen.findByText("No pudimos cargar sus clases.")).toBeOnTheScreen();
    failing = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByRole("button", { name: "Continuar" })).toBeOnTheScreen();
  });
});

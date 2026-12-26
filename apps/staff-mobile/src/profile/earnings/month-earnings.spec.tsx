import { clearMobileQueryCache } from "@pilates/mobile-core";
import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";

import { jsonResponse } from "../../test-support";
import { pinPayDay } from "../staff-pay-test-support";
import {
  danielaDecember,
  danielaMonths,
  danielaNovember,
  earningsFetcher,
  renderMonthEarnings,
} from "./month-earnings-test-support";

jest.setTimeout(20_000);

const daniela = () =>
  earningsFetcher(
    {
      "2026-12": () => jsonResponse(danielaDecember),
      "2026-11": () => jsonResponse(danielaNovember),
    },
    () => jsonResponse(danielaMonths),
  );

// Follow-up 339a, boards E-M10p and E-M10q: what a Trainer earned by month.
describe("Lo que ganaste por mes · Trainer", () => {
  pinPayDay("2026-12-17");
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("opens on the current Bolivia month with its total, paid and to collect", async () => {
    const fetcher = daniela();
    const screen = await renderMonthEarnings(fetcher);

    await waitFor(() => expect(screen.getByText("Diciembre 2026")).toBeOnTheScreen());
    expect(screen.getByText("Lo que ganaste")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Volver a Mis pagos" })).toBeOnTheScreen();
    const card = within(screen.getByTestId("month-earnings-total"));
    expect(card.getByText("Total del mes")).toBeOnTheScreen();
    expect(card.getByText("Bs 1.430")).toBeOnTheScreen();
    expect(card.getByText("Bs 390 pagado · Bs 1.040 por cobrar")).toBeOnTheScreen();
    expect(String(fetcher.mock.calls[0]?.[0])).toContain("month=2026-12");
  });

  it("lists her periods of the month with how each one stands", async () => {
    const screen = await renderMonthEarnings(daniela());

    await waitFor(() => expect(screen.getByText("Tus pagos del mes")).toBeOnTheScreen());
    expect(
      screen.getByRole("button", { name: "1–6 dic, 6 clases · pagado el lun 7 dic, Bs 390" }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Semana 7–13 dic, 10 clases · en revisión, Bs 650" }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", {
        name: "Semana 14–20 dic, 6 clases hasta hoy · en curso, Bs 390",
      }),
    ).toBeOnTheScreen();
    expect(screen.getAllByTestId("earning-row").map((row) => row.props.accessibilityLabel)).toEqual(
      [
        "1–6 dic, 6 clases · pagado el lun 7 dic, Bs 390",
        "Semana 7–13 dic, 10 clases · en revisión, Bs 650",
        "Semana 14–20 dic, 6 clases hasta hoy · en curso, Bs 390",
      ],
    );
  });

  it("opens a period's statement", async () => {
    const screen = await renderMonthEarnings(daniela());

    await fireEvent.press(
      await waitFor(() => screen.getByRole("button", { name: /^Semana 7–13 dic,/ })),
    );

    await waitFor(() =>
      expect(screen.getByTestId("pay-statement-stub")).toHaveTextContent("statement-7-13"),
    );
  });

  it("lists her earlier months newest first, each paid in full", async () => {
    const screen = await renderMonthEarnings(daniela());

    await waitFor(() => expect(screen.getByText("Meses anteriores")).toBeOnTheScreen());
    expect(
      screen.getAllByTestId("earlier-month-row").map((row) => row.props.accessibilityLabel),
    ).toEqual([
      "Noviembre 2026, Bs 1.950, Todo pagado · el mar 1 dic",
      "Octubre 2026, Bs 2.340, Todo pagado · el lun 2 nov",
      "Septiembre 2026, Bs 2.210, Todo pagado · el jue 1 oct",
    ]);
  });

  it("says what of an earlier month is still to collect", async () => {
    const [november, ...rest] = danielaMonths;
    const screen = await renderMonthEarnings(
      earningsFetcher({ "2026-12": () => jsonResponse(danielaDecember) }, () =>
        jsonResponse([{ ...november, paidCentavos: 130_000, lastPaidOn: null }, ...rest]),
      ),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("button", {
          name: "Noviembre 2026, Bs 1.950, Bs 1.300 pagado · Bs 650 por cobrar",
        }),
      ).toBeOnTheScreen(),
    );
  });

  // E-M10q: an earlier month opens the same way, back to Mis pagos, with no
  // «Meses anteriores» of its own.
  it("opens an earlier month in its place", async () => {
    const screen = await renderMonthEarnings(daniela());

    await fireEvent.press(
      await waitFor(() => screen.getByRole("button", { name: /^Noviembre 2026,/ })),
    );

    await waitFor(() => expect(screen.getByText("Noviembre 2026")).toBeOnTheScreen());
    const card = within(screen.getByTestId("month-earnings-total"));
    expect(card.getByText("Bs 1.950")).toBeOnTheScreen();
    expect(card.getByText("Todo pagado")).toBeOnTheScreen();
    expect(
      screen.getByRole("button", {
        name: "Noviembre, por mes, 30 clases · pagado el 1 dic, Bs 1.950",
      }),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Meses anteriores")).toBeNull();
    expect(screen.getByRole("button", { name: "Volver a Mis pagos" })).toBeOnTheScreen();
  });

  it("names one class in the singular and leaves out a period with none", async () => {
    const [short, week] = danielaDecember.periods;
    const december = {
      ...danielaDecember,
      periods: [
        { ...short, classCount: 1 },
        { ...week, classCount: 0 },
      ],
    };
    const screen = await renderMonthEarnings(
      earningsFetcher({ "2026-12": () => jsonResponse(december) }, () => jsonResponse([])),
    );

    await waitFor(() => expect(screen.getByText("Tus pagos del mes")).toBeOnTheScreen());
    expect(screen.getAllByTestId("earning-row").map((row) => row.props.accessibilityLabel)).toEqual(
      ["1–6 dic, 1 clase · pagado el lun 7 dic, Bs 390", "Semana 7–13 dic, en revisión, Bs 650"],
    );
  });

  it("opens the month it is given", async () => {
    const screen = await renderMonthEarnings(daniela(), "2026-11");

    await waitFor(() => expect(screen.getByText("Noviembre 2026")).toBeOnTheScreen());
    expect(screen.getByText("Todo pagado")).toBeOnTheScreen();
  });

  it("says it is loading until the month arrives", async () => {
    const screen = await renderMonthEarnings(
      earningsFetcher(
        { "2026-12": () => new Promise<Response>(() => undefined) },
        () => new Promise<Response>(() => undefined),
      ),
    );

    expect(await screen.findByLabelText("Cargando lo que ganaste")).toBeOnTheScreen();
    expect(screen.getByText("Lo que ganaste")).toBeOnTheScreen();
  });

  // Audit 2-197: her month still shows, and the section says what is missing.
  it("offers to retry when only the earlier months cannot be read", async () => {
    let fail = true;
    const screen = await renderMonthEarnings(
      earningsFetcher({ "2026-12": () => jsonResponse(danielaDecember) }, () =>
        fail ? jsonResponse({ code: "internal", status: 500 }, 500) : jsonResponse(danielaMonths),
      ),
    );

    expect(await screen.findByText("Bs 1.430")).toBeOnTheScreen();
    expect(await screen.findByText("Meses anteriores")).toBeOnTheScreen();
    expect(screen.getByText("No pudimos cargar lo que ganaste.")).toBeOnTheScreen();
    fail = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));

    await waitFor(() =>
      expect(screen.getAllByTestId("earlier-month-row").length).toBeGreaterThan(0),
    );
  });

  it("offers to retry when the month cannot be read", async () => {
    let fail = true;
    const screen = await renderMonthEarnings(
      earningsFetcher(
        {
          "2026-12": () =>
            fail
              ? jsonResponse({ code: "internal", status: 500 }, 500)
              : jsonResponse(danielaDecember),
        },
        () => jsonResponse(danielaMonths),
      ),
    );

    expect(await screen.findByText("No pudimos cargar lo que ganaste.")).toBeOnTheScreen();
    fail = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));

    await waitFor(() => expect(screen.getByText("Bs 1.430")).toBeOnTheScreen());
  });
});

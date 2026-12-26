import { clearMobileQueryCache } from "@pilates/mobile-core";
import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";

import { jsonResponse } from "../../test-support";
import { pinPayDay } from "../staff-pay-test-support";
import {
  earningsFetcher,
  evaluationStatements,
  gabrielaDecember,
  gabrielaNovember,
  gabrielaMonths,
  paulaDecember,
  paulaMonths,
  renderMonthEarnings,
} from "./month-earnings-test-support";

jest.setTimeout(20_000);

const rows = (
  screen: { getAllByTestId: (id: string) => { props: { accessibilityLabel?: string } }[] },
  id: string,
) => screen.getAllByTestId(id).map((row) => row.props.accessibilityLabel);

// Follow-up 339a, board E-M10c: the Coordinator's base and bonuses apart.
describe("Lo que ganaste por mes · Coordinator", () => {
  pinPayDay("2026-12-17");
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  const paula = () =>
    earningsFetcher({ "2026-12": () => jsonResponse(paulaDecember) }, () =>
      jsonResponse(paulaMonths),
    );

  it("says the total is so far and when she collects it", async () => {
    const screen = await renderMonthEarnings(paula());

    const card = within(await waitFor(() => screen.getByTestId("month-earnings-total")));
    expect(card.getByText("Total del mes hasta hoy")).toBeOnTheScreen();
    expect(card.getByText("Bs 3.780")).toBeOnTheScreen();
    expect(
      card.getByText("Por cobrar desde el 8 ene, más el bono · nada pagado todavía"),
    ).toBeOnTheScreen();
  });

  it("shows how the month is made up, the bonus still «Por calcular»", async () => {
    const screen = await renderMonthEarnings(paula());

    await waitFor(() => expect(screen.getByText("Cómo se compone")).toBeOnTheScreen());
    expect(screen.queryByText("Tus pagos del mes")).toBeNull();
    expect(rows(screen, "earning-row")).toEqual([
      "Base, Bs 3.500",
      "Clientas nuevas, 4 × Bs 50 · 1 × Bs 80, Bs 280",
      "Bono de renovación, Se calcula el 8 ene, Por calcular",
    ]);
  });

  it("shows a decided bonus with its amount", async () => {
    const decided = {
      ...paulaDecember,
      untilToday: false,
      concepts: [
        ...paulaDecember.concepts.slice(0, 2),
        { kind: "renewal_bonus", amountCentavos: 20_000, detail: null, decidedOn: null },
      ],
    };
    const screen = await renderMonthEarnings(
      earningsFetcher({ "2026-12": () => jsonResponse(decided) }, () => jsonResponse(paulaMonths)),
    );

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Bono de renovación, Bs 200" })).toBeOnTheScreen(),
    );
    expect(screen.getByText("Total del mes")).toBeOnTheScreen();
  });

  it("opens her month's statement from a concept", async () => {
    const screen = await renderMonthEarnings(paula());

    await fireEvent.press(await waitFor(() => screen.getByRole("button", { name: /^Base,/ })));

    await waitFor(() =>
      expect(screen.getByTestId("pay-statement-stub")).toHaveTextContent(
        "statement-paula-december",
      ),
    );
  });

  // E-M10c: an earlier month opens her liquidación (E-M06e).
  it("opens an earlier month's statement", async () => {
    const screen = await renderMonthEarnings(paula());

    await fireEvent.press(
      await waitFor(() => screen.getByRole("button", { name: /^Noviembre 2026,/ })),
    );

    await waitFor(() =>
      expect(screen.getByTestId("pay-statement-stub")).toHaveTextContent(
        "statement-paula-november",
      ),
    );
  });

  it("names the base and the bonuses of each earlier month", async () => {
    const screen = await renderMonthEarnings(paula());

    await waitFor(() => expect(screen.getByText("Meses anteriores")).toBeOnTheScreen());
    expect(rows(screen, "earlier-month-row")).toEqual([
      "Noviembre 2026, Bs 3.980, Base Bs 3.500 · bonos Bs 480 · pagado el mar 8 dic",
      "Octubre 2026, Bs 3.500, Base Bs 3.500 · sin bonos · pagado el lun 9 nov",
    ]);
  });
});

// Follow-up 339a, board E-M10n: the Nutritionist's evaluations of the month.
describe("Lo que ganaste por mes · Nutritionist", () => {
  pinPayDay("2026-12-17");
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("counts her paid evaluations and those to collect", async () => {
    const screen = await renderMonthEarnings(
      earningsFetcher({ "2026-12": () => jsonResponse(gabrielaDecember) }, () =>
        jsonResponse(gabrielaMonths),
      ),
    );

    const card = within(await waitFor(() => screen.getByTestId("month-earnings-total")));
    expect(card.getByText("Bs 450")).toBeOnTheScreen();
    expect(card.getByText("Bs 350 pagado · Bs 100 por cobrar")).toBeOnTheScreen();
    expect(screen.getByText("Tus evaluaciones del mes")).toBeOnTheScreen();
    expect(screen.queryByText("Tus pagos del mes")).toBeNull();
    await waitFor(() =>
      expect(rows(screen, "earning-row")).toEqual([
        "Pagadas, 7 evaluaciones × Bs 50, Bs 350",
        "Por cobrar, 2 evaluaciones × Bs 50, Bs 100",
      ]),
    );
    expect(rows(screen, "earlier-month-row")).toEqual([
      "Noviembre 2026, Bs 700, Por mes, antes del cambio · pagado el jue 3 dic",
    ]);
  });

  // Audit 2-199: Bs 50 and Bs 80 are not two at Bs 65.
  it("gives no price when they did not all pay the same", async () => {
    const mixed = {
      ...gabrielaDecember,
      evaluations: { paidCount: 2, paidCentavos: 13_000, pendingCount: 0, pendingCentavos: 0 },
    };
    const screen = await renderMonthEarnings(
      earningsFetcher(
        { "2026-12": () => jsonResponse(mixed) },
        () => jsonResponse([]),
        () => jsonResponse(evaluationStatements([5_000, 8_000], [])),
      ),
    );

    await waitFor(() => expect(screen.getByText("Tus evaluaciones del mes")).toBeOnTheScreen());
    expect(rows(screen, "earning-row")).toEqual(["Pagadas, 2 evaluaciones, Bs 130"]);
  });

  // E-M10n: the month she was paid as a month, before per-evaluation pay.
  it("says a month paid as a month came before the change", async () => {
    const screen = await renderMonthEarnings(
      earningsFetcher({ "2026-11": () => jsonResponse(gabrielaNovember) }, () => jsonResponse([])),
      "2026-11",
    );

    await waitFor(() => expect(screen.getByText("Tus pagos del mes")).toBeOnTheScreen());
    expect(
      screen.getByRole("button", {
        name: "Noviembre, Por mes, antes del cambio · pagado el jue 3 dic, Bs 700",
      }),
    ).toBeOnTheScreen();
  });

  it("names one evaluation in the singular and leaves out an empty side", async () => {
    const one = {
      ...gabrielaDecember,
      totalCentavos: 5_000,
      paidCentavos: 0,
      pendingCentavos: 5_000,
      evaluations: { paidCount: 0, paidCentavos: 0, pendingCount: 1, pendingCentavos: 5_000 },
    };
    const screen = await renderMonthEarnings(
      earningsFetcher({ "2026-12": () => jsonResponse(one) }, () => jsonResponse([])),
    );

    await waitFor(() => expect(screen.getByText("Tus evaluaciones del mes")).toBeOnTheScreen());
    expect(rows(screen, "earning-row")).toEqual(["Por cobrar, 1 evaluación × Bs 50, Bs 50"]);
    expect(screen.queryByText("Meses anteriores")).toBeNull();
  });
});

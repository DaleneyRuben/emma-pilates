import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { jsonResponse } from "../test-support";
import { payLine } from "../test-support/usability-fixtures";
import {
  approvedOctober,
  draftNovember,
  openMyPay,
  openStatement,
  pinPayDay,
  trainerProfile,
} from "./staff-pay-test-support";

jest.setTimeout(20_000);

const place = (day: string, time: string, type = "Mat Pilates") =>
  `${day} · ${time} · Achumani · ${type}`;
const unpaid = "3 clases sin asistencia · no se pagan todavía";

// Board E-M12 (owner, round 4): November as her own route sends it, only the
// paid lines and how many classes still wait for their attendance.
const november = {
  ...draftNovember,
  approvableOn: null,
  totalCentavos: 16_250,
  classesWithoutAttendance: 3,
  lines: [
    payLine("class", {
      detail: `${place("mar 24 nov", "08:00")} · 4 clientas`,
      amountCentavos: 6_500,
    }),
    payLine("class", {
      detail: `${place("mar 24 nov", "18:00")} · 5 clientas`,
      amountCentavos: 6_500,
    }),
    payLine("nobody_attended", {
      detail: `${place("lun 23 nov", "18:00")} · 50 % de Bs 65`,
      amountCentavos: 3_250,
    }),
    payLine("minimum_not_met", { detail: place("jue 26 nov", "08:00") }),
  ],
};

const payments = () =>
  jsonResponse([
    { id: "payment-october", amountCentavos: 32_200, paidOn: "2026-11-01", receiptUrl: null },
  ]);
const routes = { statements: () => jsonResponse([november, approvedOctober]), payments };

describe("Staff Mis pagos with classes without attendance", () => {
  pinPayDay();
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  // E-M01: one line under the card, and no deadline notice any more.
  it("says how many classes are not paid yet, under the card", async () => {
    const screen = await openMyPay(routes);

    await waitFor(() => expect(screen.getByRole("button", { name: unpaid })).toBeOnTheScreen());
    // At the largest letter the line needs 361 points: it wraps, never cut.
    expect(screen.getByText(unpaid).props.numberOfLines).toBeUndefined();
    expect(screen.queryByText(/Plazo/)).toBeNull();
    expect(screen.queryByText(/Falta tomar asistencia/)).toBeNull();
  });

  it("opens the agenda from that line", async () => {
    const screen = await openMyPay(routes);

    await fireEvent.press(await waitFor(() => screen.getByRole("button", { name: unpaid })));

    await waitFor(() => expect(screen.getByLabelText("Mi agenda")).toBeOnTheScreen());
  });

  it("shows no line when every class has its attendance", async () => {
    const screen = await openMyPay({
      statements: () =>
        jsonResponse([{ ...november, classesWithoutAttendance: 0 }, approvedOctober]),
      payments,
    });

    await waitFor(() => expect(screen.getByText("Historial")).toBeOnTheScreen());
    expect(screen.queryByText(/sin asistencia/)).toBeNull();
  });

  // E-M12: only what is paid, the line between the bar and the rows.
  it("lists only the paid lines on the statement, with the line", async () => {
    const screen = await openStatement("Pago de noviembre", routes);

    const detail = within(screen.getByTestId("pay-statement"));
    expect(detail.getByRole("button", { name: unpaid })).toBeOnTheScreen();
    expect(detail.queryByText(/Guarda la asistencia/)).toBeNull();
    expect(detail.queryByText("Falta tomar asistencia")).toBeNull();
    expect(detail.queryByText("En revisión")).toBeNull();
    expect(
      detail.getByRole("button", { name: "Nadie asistió, 1 clase × 50 % de Bs 65, Bs 32,50" }),
    ).toBeOnTheScreen();
    expect(detail.queryByText(/canceladas/i)).toBeNull();

    await fireEvent.press(detail.getByRole("button", { name: unpaid }));
    await waitFor(() => expect(screen.getByLabelText("Mi agenda")).toBeOnTheScreen());
  });

  // An older API still sends the Bs 0 lines: they stay out and count, the
  // ones in review on a line of their own (retest OBS22).
  it("leaves out the waiting lines an older API still sends", async () => {
    const older = {
      ...november,
      classesWithoutAttendance: undefined,
      lines: [
        ...november.lines,
        payLine("attendance_pending", { detail: `${place("lun 23 nov", "08:00")} · Falta` }),
        payLine("attendance_pending", { detail: `${place("mié 25 nov", "08:00")} · Falta` }),
        payLine("attendance_in_review", {
          detail: `${place("mar 24 nov", "09:00")} · En revisión`,
        }),
      ],
    };
    const screen = await openStatement("Pago de noviembre", {
      statements: () => jsonResponse([older, approvedOctober]),
      payments,
    });

    const detail = within(screen.getByTestId("pay-statement"));
    expect(
      detail.getByRole("button", { name: "2 clases sin asistencia · no se pagan todavía" }),
    ).toBeOnTheScreen();
    expect(
      detail.getByRole("button", { name: "1 clase en revisión · no se paga todavía" }),
    ).toBeOnTheScreen();
    expect(detail.queryByText("Falta tomar asistencia")).toBeNull();
    expect(detail.queryByText("En revisión")).toBeNull();
  });

  // E-M12a: only the classes with their attendance saved, each with its amount.
  it("shows the month's paid classes by day", async () => {
    const screen = await openStatement("Pago de noviembre", routes);

    await fireEvent.press(screen.getByRole("button", { name: /^Nadie asistió,/ }));

    const group = within(await waitFor(() => screen.getByTestId("pay-group")));
    expect(group.getByRole("header", { name: "Clases de noviembre" })).toBeOnTheScreen();
    expect(group.getByText("lunes 23 nov")).toBeOnTheScreen();
    expect(group.getByText("1 · Bs 32,50")).toBeOnTheScreen();
    expect(group.getByText("Achumani · nadie asistió · 50 %")).toBeOnTheScreen();
    expect(group.getByText("martes 24 nov")).toBeOnTheScreen();
    expect(group.getByText("2 · Bs 130")).toBeOnTheScreen();
    expect(group.queryByText("Falta tomar asistencia")).toBeNull();
    expect(group.queryByText("En revisión")).toBeNull();
    expect(group.queryByText("jueves 26 nov")).toBeNull();
  });

  // E-M01T: beside Mis pagos the statement carries the line, once.
  it("puts the line in the statement beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openMyPay(routes);

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(detail().getByTestId("pay-statement")).toBeOnTheScreen());
    expect(detail().getByRole("button", { name: unpaid })).toBeOnTheScreen();
    expect(screen.getAllByTestId("pay-unpaid-work")).toHaveLength(1);
  });
});

// E-M01f, E-M01fT: the Nutritionist's unmarked Evaluations, one line to Mi agenda.
describe("Nutritionist Mis pagos with unmarked Evaluations", () => {
  pinPayDay();
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  const gabriela = { ...trainerProfile, name: "Gabriela Flores", role: "nutritionist" as const };
  const evaluations = (unmarkedEvaluations: number) => ({
    ...draftNovember,
    staffMemberName: "Gabriela Flores",
    totalCentavos: 55_000,
    unmarkedEvaluations,
    lines: Array.from({ length: 11 }, (_, index) =>
      payLine("evaluation", { detail: `mar ${index + 1} nov · Ana`, amountCentavos: 5_000 }),
    ),
  });
  const agenda = {
    "/api/v1/nutritionist/evaluations": () =>
      jsonResponse({ items: [], hasMore: false, nextCursor: null }),
  };

  it("says how many Evaluations are not paid yet and opens Mi agenda", async () => {
    const line = "2 evaluaciones sin marcar · no se pagan todavía";
    const screen = await openMyPay(
      { statements: () => jsonResponse([evaluations(2)]), payments, extra: agenda },
      gabriela,
    );

    await fireEvent.press(await waitFor(() => screen.getByRole("button", { name: line })));

    await waitFor(() => expect(screen.getByLabelText("Mi agenda")).toBeOnTheScreen());
  });

  it("says one Evaluation in the singular", async () => {
    const screen = await openMyPay(
      { statements: () => jsonResponse([evaluations(1)]), payments, extra: agenda },
      gabriela,
    );

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "1 evaluación sin marcar · no se paga todavía" }),
      ).toBeOnTheScreen(),
    );
  });
});

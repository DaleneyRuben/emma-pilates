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
} from "./staff-pay-test-support";

jest.setTimeout(20_000);

const place = (day: string, time: string, type = "Mat Pilates") =>
  `${day} · ${time} · Achumani · ${type}`;

// Board E-M12: November with the batch's new lines (decision 1.4).
const november = {
  ...draftNovember,
  approvableOn: null,
  totalCentavos: 16_250,
  lines: [
    payLine("class", {
      detail: `${place("mar 24 nov", "08:00")} · 4 clientas`,
      amountCentavos: 6_500,
    }),
    payLine("class", {
      detail: `${place("mar 24 nov", "18:00")} · 5 clientas`,
      amountCentavos: 6_500,
    }),
    payLine("attendance_pending", {
      detail: `${place("lun 23 nov", "08:00")} · Falta tomar asistencia`,
    }),
    payLine("attendance_pending", {
      detail: `${place("mié 25 nov", "08:00")} · Falta tomar asistencia`,
    }),
    payLine("attendance_in_review", {
      detail: `${place("mar 24 nov", "09:00", "Reformer Pilates")} · En revisión`,
    }),
    payLine("nobody_attended", {
      detail: `${place("lun 23 nov", "18:00")} · 50 % de Bs 65`,
      amountCentavos: 3_250,
    }),
    payLine("minimum_not_met", { detail: place("jue 26 nov", "08:00") }),
  ],
};

const routes = {
  statements: () => jsonResponse([november, approvedOctober]),
  payments: () =>
    jsonResponse([
      { id: "payment-october", amountCentavos: 32_200, paidOn: "2026-11-01", receiptUrl: null },
    ]),
};

describe("Staff Mis pagos with the attendance lines", () => {
  pinPayDay();
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  // E-M01: the notice under the card while classes wait.
  it("tells the Trainer which classes wait and until when", async () => {
    const screen = await openMyPay(routes);

    const notice = within(await waitFor(() => screen.getByTestId("pay-attendance-notice")));
    expect(
      notice.getByText("Falta tomar asistencia de 2 clases · 1 clase en revisión"),
    ).toBeOnTheScreen();
    expect(notice.getByText("Van en Bs 0 hasta que la guardes. Plazo: 8 dic.")).toBeOnTheScreen();
  });

  // E-M12: one row per new kind; a Bs 0 cancellation is gone.
  it("lists the new lines on the statement and reminds her of the deadline", async () => {
    const screen = await openStatement("Pago de noviembre", routes);

    const detail = within(screen.getByTestId("pay-statement"));
    expect(detail.getByText("Guarda la asistencia antes del 8 dic.")).toBeOnTheScreen();
    expect(
      detail.getByRole("button", { name: "Falta tomar asistencia, 2 clases, Bs 0" }),
    ).toBeOnTheScreen();
    const review = within(detail.getByRole("button", { name: /^En revisión, 1 clase/ }));
    expect(review.queryByText(/^Bs/)).toBeNull();
    expect(
      detail.getByRole("button", { name: "Nadie asistió, 1 clase × 50 % de Bs 65, Bs 32,50" }),
    ).toBeOnTheScreen();
    expect(detail.queryByText(/canceladas/i)).toBeNull();
  });

  // E-M12 → E-I14: the waiting row opens her agenda, where she takes attendance.
  it("opens the agenda from the classes that wait for attendance", async () => {
    const screen = await openStatement("Pago de noviembre", routes);

    await fireEvent.press(screen.getByRole("button", { name: /^Falta tomar asistencia,/ }));

    await waitFor(() => expect(screen.getByLabelText("Mi agenda")).toBeOnTheScreen());
  });

  // E-M12a: every class of the month by day, each waiting one tagged.
  it("shows the month's classes by day with their tags", async () => {
    const screen = await openStatement("Pago de noviembre", routes);

    await fireEvent.press(screen.getByRole("button", { name: /^Nadie asistió,/ }));

    const group = within(await waitFor(() => screen.getByTestId("pay-group")));
    expect(group.getByRole("header", { name: "Clases de noviembre" })).toBeOnTheScreen();
    expect(group.getByText("lunes 23 nov")).toBeOnTheScreen();
    expect(group.getByText("2 · Bs 32,50")).toBeOnTheScreen();
    expect(group.getByText("Achumani · nadie asistió · 50 %")).toBeOnTheScreen();
    expect(group.getByText("Bs 32,50")).toBeOnTheScreen();
    expect(group.getByText("martes 24 nov")).toBeOnTheScreen();
    expect(group.getByText("3 · Bs 130")).toBeOnTheScreen();
    expect(group.getAllByText("Falta tomar asistencia")).toHaveLength(2);
    expect(group.getByText("En revisión")).toBeOnTheScreen();
    expect(group.queryByText("jueves 26 nov")).toBeNull();
    // [GAP BG-10] a waiting class's row opens nothing yet: no chevron.
    expect(group.queryByRole("button", { name: /Falta tomar asistencia/ })).toBeNull();
  });

  // E-M01T: beside Mis pagos the statement carries the long notice.
  it("puts the long notice in the statement beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openMyPay(routes);

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(detail().getByTestId("pay-statement")).toBeOnTheScreen());
    expect(
      detail().getByText("Falta tomar asistencia de 2 clases · 1 clase en revisión"),
    ).toBeOnTheScreen();
    expect(detail().getByText("Van en Bs 0 hasta que la guardes. Plazo: 8 dic.")).toBeOnTheScreen();
    expect(screen.getAllByTestId("pay-attendance-notice")).toHaveLength(1);
  });
});

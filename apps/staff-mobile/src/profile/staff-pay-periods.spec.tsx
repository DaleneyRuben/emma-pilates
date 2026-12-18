import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { payLine } from "../test-support/usability-fixtures";
import { draftNovember, openMyPay, pinPayDay } from "./staff-pay-test-support";

jest.setTimeout(20_000);

// AFT-027 (E-M01q, option A): Andrea's quincena 1–15 dic is over and one
// class still waits for its Attendance; today is jue 17 dic.
const held = {
  ...draftNovember,
  id: "statement-held",
  month: "2026-12-01",
  periodStart: "2026-12-01",
  periodEnd: "2026-12-16",
  approvableOn: "2026-12-16",
  periodLabel: "1–15 dic",
  totalCentavos: 6_500,
  classesWithoutAttendance: 1,
  missingAttendance: [{ day: "mar 15 dic", time: "19:00", classType: "Reformer" }],
  lines: [payLine("class", { detail: "lun 14 dic · 10:00 · Centro · Reformer · 3 clientas" })],
};

describe("Staff Mis pagos by pay period", () => {
  pinPayDay("2026-12-17");
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  it("says which class holds her quincena and opens her agenda to save it", async () => {
    const screen = await openMyPay({ statements: () => jsonResponse([held]) });

    expect(
      await screen.findByText(
        "Falta guardar la asistencia de Reformer del mar 15 dic, 19:00. Tu quincena se revisa cuando la guardes.",
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/sin asistencia · no se paga/)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Guardar asistencia" }));

    await waitFor(() => expect(screen.getByLabelText("Mi agenda")).toBeOnTheScreen());
  });

  // Follow-up 339a (E-M01p, E-M02p, E-M03p): the way into her months.
  it("offers what she earned by month", async () => {
    const screen = await openMyPay({ statements: () => jsonResponse([held]) });

    expect(await screen.findByRole("button", { name: "Lo que ganaste por mes" })).toBeOnTheScreen();
  });
});

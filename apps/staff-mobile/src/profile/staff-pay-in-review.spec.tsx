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

const waiting = "2 clases sin asistencia · no se pagan todavía";
const inReview = "1 clase en revisión · no se paga todavía";

// Retest OBS22: a class in review (she marked someone attended, the front desk
// recorded no arrival) pays Bs 0 until the Administrator answers; her own
// route leaves its line out and sends how many there are.
const november = {
  ...draftNovember,
  approvableOn: null,
  totalCentavos: 6_500,
  classesWithoutAttendance: 2,
  classesInReview: 1,
  lines: [
    payLine("class", {
      detail: "mar 24 nov · 08:00 · Achumani · Mat Pilates · 4 clientas",
      amountCentavos: 6_500,
    }),
  ],
};
const payments = () => jsonResponse([]);
const routes = { statements: () => jsonResponse([november, approvedOctober]), payments };

describe("Staff Mis pagos with classes in review", () => {
  pinPayDay();
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  it("says how many classes are in review, after those without attendance", async () => {
    const screen = await openMyPay(routes);

    const review = await waitFor(() => screen.getByRole("button", { name: inReview }));
    const links = screen.getAllByRole("button", { name: /no se pagan? todavía/ });
    expect(links.map((link) => link.props.accessibilityLabel)).toEqual([waiting, inReview]);

    await fireEvent.press(review);
    await waitFor(() => expect(screen.getByLabelText("Mi agenda")).toBeOnTheScreen());
  });

  it("shows only the review line when every class has its attendance", async () => {
    const screen = await openMyPay({
      statements: () =>
        jsonResponse([{ ...november, classesWithoutAttendance: 0 }, approvedOctober]),
      payments,
    });

    await waitFor(() => expect(screen.getByRole("button", { name: inReview })).toBeOnTheScreen());
    expect(screen.queryByText(/sin asistencia/)).toBeNull();
  });

  it("shows no review line when no class is in review", async () => {
    const screen = await openMyPay({
      statements: () => jsonResponse([{ ...november, classesInReview: 0 }, approvedOctober]),
      payments,
    });

    await waitFor(() => expect(screen.getByRole("button", { name: waiting })).toBeOnTheScreen());
    expect(screen.queryByText(/en revisión/)).toBeNull();
  });

  it("puts both lines on the statement, between the bar and the rows", async () => {
    const screen = await openStatement("Pago de noviembre", routes);

    const detail = within(screen.getByTestId("pay-statement"));
    expect(detail.getByRole("button", { name: waiting })).toBeOnTheScreen();
    await fireEvent.press(detail.getByRole("button", { name: inReview }));
    await waitFor(() => expect(screen.getByLabelText("Mi agenda")).toBeOnTheScreen());
  });

  it("puts both lines once in the statement beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openMyPay(routes);

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(detail().getByTestId("pay-statement")).toBeOnTheScreen());
    expect(detail().getByRole("button", { name: inReview })).toBeOnTheScreen();
    expect(screen.getAllByTestId("pay-unpaid-review")).toHaveLength(1);
    expect(screen.getAllByTestId("pay-unpaid-work")).toHaveLength(1);
  });
});

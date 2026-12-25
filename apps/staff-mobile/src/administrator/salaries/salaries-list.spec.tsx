import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";
import {
  allRows,
  attendanceReviews,
  attendanceReviewsPath,
  camila,
  homeRoutes,
  lucia,
  paula,
  staffPay,
  staffPayPath,
} from "./salaries-test-support";

jest.setTimeout(20_000);

async function openSalaries(rows: typeof allRows, openReviews: number | "failed" = 0) {
  const fetcher = routeFetcher(
    homeRoutes({
      [staffPayPath]: () => jsonResponse(staffPay(rows)),
      [attendanceReviewsPath]: () =>
        openReviews === "failed"
          ? jsonResponse({ code: "internal_error", status: 500 }, 500)
          : jsonResponse(attendanceReviews(openReviews)),
    }),
  );
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
  await fireEvent.press(
    await screen.findByTestId("administrator-home-salaries", {}, { timeout: 10_000 }),
  );
  await screen.findByRole("header", { name: "Sueldos" });
  return screen;
}

// E-D31 (owner, 2026-11-28): what each staff member is owed this month and
// what was paid, for the Administrator only.
describe("Sueldos del personal", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // Audit 2-144 (common cause A): the reviews that hold a salary back may exist.
  it("says the attendance to review did not load", async () => {
    const screen = await openSalaries(allRows, "failed");

    expect(await screen.findByText("No pudimos cargar las asistencias.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
  });

  it("leads with what is left to pay and lists each person by standing (E-D31)", async () => {
    const screen = await openSalaries(allRows);

    // E-D31: the hero is the count and the total, without «en total».
    expect(await screen.findByLabelText("Por pagar · 4 · Bs 5.720")).toBeOnTheScreen();
    expect(screen.queryByText("en total")).toBeNull();
    expect(screen.queryByTestId("salaries-review-notice")).toBeNull();
    const sofia = within(screen.getByTestId("salary-row-statement-sofia"));
    expect(sofia.getByText("SM")).toBeOnTheScreen();
    expect(sofia.getByText("Sofía Mercado")).toBeOnTheScreen();
    expect(sofia.getByText("Nutricionista")).toBeOnTheScreen();
    expect(sofia.getByText("Bs 450")).toBeOnTheScreen();
    // Audit SD-02 (E-D31): «QR con problema» in compacto-600, the amount in Lora 18.
    expect(
      within(screen.getByTestId("salary-row-statement-camila")).getByText("QR con problema"),
    ).toHaveStyle({ fontFamily: "FiraSans_500Medium", fontSize: 14 });
    expect(sofia.getByText("Bs 450")).toHaveStyle({
      fontFamily: "CrimsonPro_600SemiBold",
      fontSize: 20,
    });
    // E-D31: both groups carry their title in small capitals, joined to the list above.
    expect(screen.getByText("Más adelante")).toHaveStyle({ textTransform: "uppercase" });
    expect(screen.getByTestId("salaries-later")).toHaveStyle({ borderTopWidth: 0, marginTop: -10 });
    expect(screen.getByTestId("salaries-paid")).toHaveStyle({ borderTopWidth: 0, marginTop: -10 });
    expect(
      within(screen.getByTestId("salary-row-statement-paula")).getByText("Desde el 8 dic"),
    ).toBeOnTheScreen();
    expect(screen.getByText("Pagado")).toHaveStyle({ textTransform: "uppercase" });
    const paid = within(screen.getByTestId("salary-row-statement-lucia"));
    expect(paid.getByText("Pagado el 25 nov")).toBeOnTheScreen();
    expect(paid.getByText("Bs 975")).toBeOnTheScreen();
  });

  // E-D31 [BE]: a trainer's salary cannot be paid while her attendance is in review.
  it("asks to resolve the attendance in review first and opens it (E-D31)", async () => {
    const screen = await openSalaries(allRows, 2);

    const notice = within(await screen.findByTestId("salaries-review-notice"));
    expect(notice.getByText("Resuelve 2 asistencias antes de aprobar")).toBeOnTheScreen();
    await fireEvent.press(notice.getByRole("button", { name: "Ver" }));
    expect(await screen.findByRole("header", { name: "Asistencia por revisar" })).toBeOnTheScreen();
  });

  it("names a single attendance in review", async () => {
    const screen = await openSalaries([paula, lucia], 1);

    expect(await screen.findByText("Resuelve 1 asistencia antes de aprobar")).toBeOnTheScreen();
  });

  it("opens only the people who can be paid now", async () => {
    const screen = await openSalaries(allRows);

    expect(
      await screen.findByRole("button", { name: "Pagar a Sofía Mercado, Bs 450" }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /Paula Vargas/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Lucía Rojas/ })).toBeNull();
  });

  it("says nobody is left to pay without the block", async () => {
    const screen = await openSalaries([paula, lucia]);

    const card = await screen.findByTestId("salaries-all-clear");
    expect(within(card).getByText("Todo al día")).toBeOnTheScreen();
    expect(within(card).getByText("No hay sueldos por pagar")).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^Por pagar ·/)).toBeNull();
  });

  it("keeps a problem with the QR on the row of someone to pay", async () => {
    const screen = await openSalaries([camila]);

    expect(
      await screen.findByRole("button", {
        name: "Pagar a Camila Torres, Bs 1.040, QR con problema",
      }),
    ).toBeOnTheScreen();
  });

  // Audit E1 (decision 7, D32T): on a tablet the chosen person's payment
  // stands beside Sueldos; a tap on another changes it in place.
  it("shows the first payment beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openSalaries(allRows);

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    const first = screen.getAllByRole("button", { name: /^Pagar a / })[0];
    const firstName = /^Pagar a ([^,]+),/.exec(String(first.props.accessibilityLabel))?.[1] ?? "";
    await waitFor(() =>
      expect(detail().getByRole("header", { name: firstName })).toBeOnTheScreen(),
    );
    expect(detail().queryByRole("button", { name: /^Volver/ })).toBeNull();
    // E-D31T, E-D32T: the open salary row is square, its words 12 inside.
    expect(first).toHaveStyle({
      backgroundColor: "#93615D",
      borderRadius: 0,
      paddingHorizontal: 12,
    });
    // Board D32T (rule 19): beside Sueldos' hero the payment's amount is a white card.
    expect(detail().getByTestId("pay-salary-block")).toHaveStyle({
      backgroundColor: "transparent",
    });

    await fireEvent.press(screen.getByRole("button", { name: "Pagar a Sofía Mercado, Bs 450" }));
    await waitFor(() =>
      expect(detail().getByRole("header", { name: "Sofía Mercado" })).toBeOnTheScreen(),
    );
    expect(screen.getByRole("button", { name: "Pagar a Sofía Mercado, Bs 450" })).toHaveStyle({
      backgroundColor: "#93615D",
    });
    jest.restoreAllMocks();
  });
});

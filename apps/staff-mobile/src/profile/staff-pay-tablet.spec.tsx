import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions, StyleSheet } from "react-native";

import { jsonResponse } from "../test-support";
import { approvedOctober, draftNovember, openMyPay, pinPayDay } from "./staff-pay-test-support";

jest.setTimeout(20_000);

type Node = ReturnType<Awaited<ReturnType<typeof openMyPay>>["getByTestId"]>;

/** The style of the scroll's content `node` stands in. */
function columnStyle(node: Node) {
  let at: Node | null = node;
  while (at !== null && at.props.contentContainerStyle === undefined) at = at.parent;
  return at?.props.contentContainerStyle;
}

// Boards E-M01T and E-M06T: Mis pagos beside the chosen statement on a tablet.
describe("Staff Mis pagos on a tablet", () => {
  pinPayDay();
  beforeEach(() => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
  });
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  // E-M01T: the list column holds only the header, Historial and the QR row;
  // the total stands in the panel.
  it("leaves the summary card out of the list beside the statement", async () => {
    const screen = await openMyPay();

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(detail().getByTestId("pay-statement")).toBeOnTheScreen());
    const list = within(screen.getByTestId("list-detail-list"));
    expect(list.getByText("Historial")).toBeOnTheScreen();
    expect(list.queryByTestId("pay-summary")).toBeNull();
    // 10A leaves the title over the list as it was.
    expect(list.queryByTestId("root-header-content")).toBeNull();
    expect(screen.queryByTestId("pay-summary")).toBeNull();
  });

  // Audit 2-201 (E-M01pT to E-M01rT): a running quincena keeps its card in the one column.
  it("keeps one column while a quincena runs", async () => {
    const running = { ...draftNovember, periodStart: "2026-11-16", periodEnd: "2026-12-01" };
    const screen = await openMyPay({
      statements: () => jsonResponse([running, approvedOctober]),
    });

    expect(await screen.findByTestId("pay-summary")).toBeOnTheScreen();
    expect(screen.queryByTestId("list-detail")).toBeNull();
    // 10A: the title keeps the column's edges.
    expect(screen.getByTestId("root-header-content")).toHaveStyle({ maxWidth: 560 });
    // Tester 5-25: the scroll's own margins left the card 16 pt inside that title.
    expect(StyleSheet.flatten(columnStyle(screen.getByTestId("pay-summary")))).toMatchObject({
      maxWidth: 560,
      paddingHorizontal: 0,
    });
  });

  it("gives the empty Mis pagos the edges of its title", async () => {
    const screen = await openMyPay({
      payments: () => jsonResponse([]),
      statements: () => jsonResponse([]),
    });

    const title = await screen.findByText("Todavía no tienes pagos");
    expect(screen.getByTestId("root-header-content")).toHaveStyle({ maxWidth: 560 });
    expect(StyleSheet.flatten(columnStyle(title))).toMatchObject({
      maxWidth: 560,
      paddingHorizontal: 0,
    });
  });

  // The month that waits for her attendance keeps its card and its button in sight.
  it("keeps one column while an earlier month is held and this one runs", async () => {
    const running = {
      ...draftNovember,
      id: "statement-december",
      month: "2026-12-01",
      periodStart: "2026-12-01",
      periodEnd: "2027-01-01",
      approvableOn: "2027-01-01",
    };
    const heldNovember = {
      ...draftNovember,
      approvableOn: "2026-12-01",
      classesWithoutAttendance: 1,
      missingAttendance: [{ day: "sáb 28 nov", time: "19:00", classType: "Reformer" }],
    };
    jest.setSystemTime(new Date("2026-12-02T15:00:00.000Z"));
    const screen = await openMyPay({ statements: () => jsonResponse([running, heldNovember]) });

    expect(await screen.findByRole("button", { name: "Guardar asistencia" })).toBeOnTheScreen();
    expect(screen.queryByTestId("list-detail")).toBeNull();
  });

  // E-M01dT: with nothing open the last payment stands in one 560 column, and
  // a statement opens beside the list only once tapped.
  it("keeps one column with the last payment until a statement is tapped", async () => {
    const screen = await openMyPay({ statements: () => jsonResponse([approvedOctober]) });

    const summary = within(await waitFor(() => screen.getByTestId("pay-summary")));
    expect(summary.getByText("Último pago · dom 1 nov")).toBeOnTheScreen();
    expect(screen.queryByTestId("list-detail")).toBeNull();
    const october = screen.getByRole("button", { name: /^Pago de octubre,/ });
    expect(october).not.toHaveStyle({ backgroundColor: "#93615D" });

    await fireEvent.press(october);
    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(detail().getByTestId("pay-statement")).toBeOnTheScreen());
    expect(screen.getByRole("button", { name: /^Pago de octubre,/ })).toHaveStyle({
      backgroundColor: "#93615D",
      // E-M01T: 16 pt corners.
      borderRadius: 16,
    });
  });

  // E-M07T: a concept opens by day beside its statement, its row filled.
  it("opens a concept by day beside its statement", async () => {
    const screen = await openMyPay();
    await fireEvent.press(
      await waitFor(() => screen.getByRole("button", { name: /^Pago de octubre,/ })),
    );
    const panel = within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(panel.getByText("Octubre 2026")).toBeOnTheScreen());

    await fireEvent.press(
      panel.getByRole("button", { name: /^Clases canceladas por pocas reservas,/ }),
    );
    const split = await waitFor(() => screen.getByTestId("pay-statement-split"));
    const statement = within(within(split).getByTestId("pay-statement-split-list"));
    const day = () => within(within(split).getByTestId("pay-statement-split-detail"));
    expect(statement.getByText("Octubre 2026")).toBeOnTheScreen();
    expect(
      statement.getByRole("button", { name: /^Clases canceladas por pocas reservas,/ }),
    ).toHaveStyle({
      backgroundColor: "#93615D",
    });
    await waitFor(() =>
      expect(day().getByText("Clases canceladas por pocas reservas")).toBeOnTheScreen(),
    );
    expect(day().getByTestId("pay-group")).toBeOnTheScreen();

    await fireEvent.press(statement.getByRole("button", { name: /^Clases dictadas,/ }));
    await waitFor(() => expect(day().getByText("Clases dictadas")).toBeOnTheScreen());
    expect(statement.getByRole("button", { name: /^Clases dictadas,/ })).toHaveStyle({
      backgroundColor: "#93615D",
    });
    expect(
      statement.getByRole("button", { name: /^Clases canceladas por pocas reservas,/ }),
    ).not.toHaveStyle({
      backgroundColor: "#93615D",
    });
  });

  // Tester iPad R-2b: saving attendance recreated the open draft under a new
  // id; the panel shows the same period instead of «Este pago ya no está».
  it("keeps the panel on the same period when its statement comes back with a new id", async () => {
    let november = draftNovember;
    const screen = await openMyPay({
      statements: () => jsonResponse([november, approvedOctober]),
    });
    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(detail().getByText("Noviembre 2026")).toBeOnTheScreen());

    november = { ...draftNovember, id: "statement-november-again", totalCentavos: 13_000 };
    // The refresh control host is the list's scroll view's first child.
    let scroll = screen.getByText("Historial").parent;
    while (scroll !== null && scroll.props.refreshControl === undefined) scroll = scroll.parent;
    const [refreshControl] = scroll?.children ?? [];
    await fireEvent(refreshControl as Parameters<typeof fireEvent>[0], "refresh");

    await waitFor(() => expect(detail().getByText("Bs 130")).toBeOnTheScreen());
    expect(screen.queryByText("Este pago ya no está")).toBeNull();
    expect(screen.getByRole("button", { name: /^Pago de noviembre,/ })).toHaveStyle({
      backgroundColor: "#93615D",
    });
  });
});

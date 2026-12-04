import { cleanup, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse, routeFetcher } from "../test-support";
import {
  baseRoutes,
  boliviaInstant,
  day,
  firstDay,
  openProfileRow,
  page,
  upcomingEvaluation,
} from "./evaluation-test-support";

jest.setTimeout(30_000);

// Walkthrough finding 64: «Pagada» is said only once the studio confirmed
// the transfer.
const paid = (paymentState: string | undefined, overrides: Record<string, unknown> = {}) =>
  upcomingEvaluation("evaluation-paid", boliviaInstant(firstDay, "09:00"), {
    included: false,
    priceCentavos: 7_000,
    paymentId: "payment-1",
    paymentState,
    receiptAttached: true,
    cancellable: true,
    reschedulable: false,
    ...overrides,
  });

const hidden = { includeHiddenElements: true };

// C13c–C13h, C15: the state line is the kit's aviso strip with its glyph.
const expectLine = (screen: Awaited<ReturnType<typeof openWith>>, glyph: string) => {
  const line = screen.getByTestId("next-evaluation-line");
  expect(line).toHaveStyle({ backgroundColor: "#FFFBFB", borderRadius: 14, paddingVertical: 10 });
  expect(within(line).getByTestId(`glyph-${glyph}`, hidden)).toBeTruthy();
};

const openWith = (upcoming: unknown[], past: unknown[] = []) =>
  openProfileRow(
    routeFetcher({
      ...baseRoutes(),
      "/api/v1/evaluations?scope=upcoming": () => jsonResponse(page(upcoming)),
      "/api/v1/evaluations?scope=past": () => jsonResponse(page(past)),
    }),
    "Evaluación nutricional",
  );

describe("The payment state of a paid Evaluation", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says «Pago en revisión» while the transfer is pending", async () => {
    const screen = await openWith([paid("pending")]);

    const card = await screen.findByTestId("next-evaluation");
    expect(within(card).getByText(/Pago en revisión · llega 10 min antes$/)).toBeOnTheScreen();
    expect(
      screen.getByText("El estudio revisa tu comprobante de Bs 70 y te avisa por la app."),
    ).toHaveStyle({ fontSize: 14 });
    expectLine(screen, "info");
    expect(screen.queryByText(/^Pagada/)).toBeNull();
  });

  it("offers both Cambiar fecha and Cancelar evaluación while the transfer is pending", async () => {
    const screen = await openWith([paid("pending", { reschedulable: true })]);

    expect(await screen.findByRole("button", { name: "Cambiar fecha" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cancelar evaluación" })).toBeOnTheScreen();
  });

  it("says «Pago rechazado» once the transfer is rejected", async () => {
    const screen = await openWith([paid("rejected")]);

    const card = await screen.findByTestId("next-evaluation");
    expect(within(card).getByText(/Pago rechazado · llega 10 min antes$/)).toBeOnTheScreen();
    expectLine(screen, "alert");
    expect(screen.getByRole("button", { name: "Cancelar evaluación" })).toBeOnTheScreen();
  });

  it("says «Pagada» once the transfer is confirmed", async () => {
    const screen = await openWith([paid("confirmed", { cancellable: false, reschedulable: true })]);

    const card = await screen.findByTestId("next-evaluation");
    expect(within(card).getByText(/Pagada · llega 10 min antes$/)).toBeOnTheScreen();
    expect(
      screen.getByText("Puedes reprogramarla hasta 3 horas antes. El pago sigue con ella."),
    ).toBeOnTheScreen();
    expectLine(screen, "clock");
    expect(screen.queryByRole("button", { name: "Cancelar evaluación" })).toBeNull();
  });

  it("keeps «Pagada» for a server that does not send the payment state", async () => {
    const screen = await openWith([paid(undefined)]);

    const card = await screen.findByTestId("next-evaluation");
    expect(within(card).getByText(/Pagada · llega 10 min antes$/)).toBeOnTheScreen();
    expect(screen.getByText("Puedes cancelarla hasta 3 horas antes.")).toBeOnTheScreen();
  });

  it("labels a past paid Evaluation whose transfer is still pending", async () => {
    const past = upcomingEvaluation("evaluation-past", new Date(Date.now() - 20 * day), {
      included: false,
      paymentId: "payment-2",
      paymentState: "pending",
    });
    const screen = await openWith([], [past]);

    expect(await screen.findByText("Anteriores")).toBeOnTheScreen();
    expect(screen.getByText("Pago en revisión")).toBeOnTheScreen();
    // C15s / C13g (audits CF-14, CG-08): the state sits in an outline label.
    const pill = screen.getByTestId("evaluation-past-state");
    expect(within(pill).getByText("Pago en revisión")).toBeOnTheScreen();
    expect(pill).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderColor: "#CDA697",
      borderRadius: 8,
      borderWidth: 1,
    });
  });
});

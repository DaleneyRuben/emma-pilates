import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { expectButtonBlock } from "../block-test-support";
import { formatCivilDate } from "../home/home-format";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { freezeRange } from "./freeze-window";

jest.setTimeout(20_000);

const hidden = { includeHiddenElements: true };
const today = boliviaCivilDate(new Date());
const endsOn = addCivilDays(today, 80);

const view = (extra: Record<string, unknown> = {}) => ({
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Trimestral 24 clases",
    originalClassAllowance: 24,
    remainingClassAllowance: 24,
    startsOn: addCivilDays(today, -10),
    endsOn,
    extraClasses: 1,
    extraClassesLine: "Clases extra: 1 · Campaña",
  },
  nextSubscription: null,
  freeze: null,
  canRequestFreeze: true,
  founderRenewalDeadline: addCivilDays(endsOn, 8),
  ...extra,
});

async function openMiPlan(subscription: unknown) {
  const screen = await render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          "/api/v1/clients/current": () =>
            jsonResponse({ id: "client-1", name: "Carla Ríos", email: "carla@example.com" }),
          "/api/v1/clients/current/subscription": () => jsonResponse(subscription),
        }),
      )}
    />,
  );
  await waitFor(() => expect(screen.getByRole("button", { name: /^Mi plan, / })).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("button", { name: /^Mi plan, / }));
  await waitFor(() => expect(screen.getByTestId("subscription-hero")).toBeOnTheScreen());
  return screen;
}

// Owner, 2026-12-24 (option 7B, follow-up 361): one ring, one solid button and
// the rest as rows. FIX-082: the end said once.
describe("Mi plan, one ring and one button", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("names the plan over its ring, with where the extra classes come from", async () => {
    const screen = await openMiPlan(view());

    const head = within(screen.getByTestId("subscription-hero"));
    expect(head.getByRole("header", { name: "Trimestral 24 clases" })).toHaveStyle({
      fontFamily: "Oranienbaum_400Regular",
      fontSize: 34,
      textAlign: "center",
    });
    expect(head.getByText("Mi plan · Activo")).toHaveStyle({
      color: "#6A4643",
      textTransform: "uppercase",
    });
    expect(head.getByText("24 del plan + 1 de regalo (campaña)")).toBeOnTheScreen();
    expect(head.getByText(`Vence el ${formatCivilDate(endsOn)}`)).toBeOnTheScreen();
    const ring = within(screen.getByRole("image", { name: "25 clases restantes de 25" }));
    expect(ring.getByText("25")).toHaveStyle({ fontSize: 80 });
    expect(ring.getByText("clases restantes")).toBeOnTheScreen();
    expect(ring.getByText("de 25")).toBeOnTheScreen();
    expect(screen.queryByText("Clases extra: 1 · Campaña")).toBeNull();
    // Redesign, rule 1: the back control names Inicio, where she came from.
    expect(screen.getByRole("button", { name: "Volver a Inicio" })).toBeOnTheScreen();
  });

  it("names every origin of the extra classes", async () => {
    const base = view();
    const screen = await openMiPlan({
      ...base,
      subscription: {
        ...base.subscription,
        extraClasses: 2,
        extraClassesLine: "Clases extra: 2 · 1 de invitación · 1 de campaña",
      },
    });

    expect(
      screen.getByText("24 del plan + 2 de regalo (1 de invitación, 1 de campaña)"),
    ).toBeOnTheScreen();
  });

  it("books as the one solid button and renews from the list, with the discount", async () => {
    const screen = await openMiPlan(view());

    const action = screen.getByTestId("subscription-action");
    expectButtonBlock(action);
    expect(within(action).getByRole("button", { name: "Reservar una clase" })).toHaveStyle({
      backgroundColor: "#93615D",
    });
    const rows = within(screen.getByTestId("subscription-rows"));
    expect(rows.getAllByRole("button").map((row) => row.props.accessibilityLabel)).toEqual([
      "Renovar mi plan",
      "Pausar plan",
    ]);
    expect(
      rows.getByText(
        `Renueva antes del ${formatCivilDate(addCivilDays(endsOn, 8))} y mantienes tu 15 % de descuento.`,
      ),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Reservar una clase" }));
    await waitFor(() => expect(screen.getByTestId("browse-day-strip")).toBeOnTheScreen());
  });

  it("shows the Freeze as one row that opens its detail", async () => {
    const start = addCivilDays(today, 2);
    const end = addCivilDays(today, 4);
    const screen = await openMiPlan(
      view({
        freeze: { id: "freeze-1", state: "approved", startsOn: start, endsOn: end },
        canRequestFreeze: false,
      }),
    );

    const row = screen.getByRole("button", { name: /^En pausa d/ });
    expect(
      within(row).getByText(`En pausa d${freezeRange(start, end).slice(1)}`),
    ).toBeOnTheScreen();
    // Round 2 C12d: the tag alone, without its «· …» tail.
    expect(within(row).getByText("Aprobada")).toBeOnTheScreen();
    expect(within(row).getByTestId("glyph-circlePause", hidden)).toBeOnTheScreen();
    expect(screen.queryByText("Tus reservas de esos días volvieron a tu plan.")).toBeNull();

    await fireEvent.press(row);

    expect(screen.getByText("Tus reservas de esos días volvieron a tu plan.")).toBeOnTheScreen();
    expect(screen.queryByText(/^Esos días no puedes reservar/)).toBeNull();
  });

  it("keeps freezing as a row without a tinted disc", async () => {
    const screen = await openMiPlan(view());

    expect(screen.getByRole("button", { name: "Pausar plan" })).toBeOnTheScreen();
    expect(screen.getByTestId("glyph-circlePause", hidden)).toHaveProp("stroke", "#4A4A4A");
  });
});

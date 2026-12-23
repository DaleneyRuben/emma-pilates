import { cleanup, within } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Linking } from "react-native";

import { jsonResponse } from "../test-support";
import { assistantRoutes, openLucia, overview, today } from "./assistant-fixtures";

jest.setTimeout(20_000);
jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

const civilIn = (days: number) => {
  const date = new Date(`${today}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

// Staff pick E4 A (E-C08, E-C09): the plan as the 600 hero, the Freeze on its own
// row, and the actions on top according to the role.
describe("Ficha de la clienta, pick E4 A", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.mocked(Linking.openURL).mockClear();
  });

  it("puts the plan in the 600 hero", async () => {
    const screen = await openLucia(assistantRoutes());

    const block = screen.getByTestId("client-plan-card");
    expect(block).toHaveStyle({ backgroundColor: "#DABDB8" });
    const inside = within(block);
    expect(inside.getByText("Paquete de 8 clases")).toBeOnTheScreen();
    // Redesign E-C08: the state is a plain label on the plan's main card.
    expect(inside.getByText("Activa")).toHaveStyle({ color: "#6A4643" });
    expect(inside.getByText("5")).toBeOnTheScreen();
    expect(inside.getByText("clases disponibles")).toBeOnTheScreen();
    expect(inside.getByText("Vence el lun 12 oct")).toBeOnTheScreen();
  });

  it("gives the Assistant «Reservar clase» and «Registrar pago» on top, then her records", async () => {
    const screen = await openLucia(assistantRoutes());

    const actions = within(screen.getByTestId("client-overview-actions"));
    expect(actions.getByRole("button", { name: "Reservar clase" })).toBeEnabled();
    expect(actions.getByRole("button", { name: "Registrar pago" })).toBeEnabled();
    const rows = within(screen.getByTestId("client-overview-rows"));
    expect(rows.getByRole("button", { name: /^Reservas, / })).toBeOnTheScreen();
    // Redesign E-C08: each record row has its icon on a rosa 100 disc.
    expect(rows.getAllByTestId("plain-row-disc", { includeHiddenElements: true })).toHaveLength(2);
    expect(rows.getByRole("button", { name: "Historial de clases" })).toBeOnTheScreen();
    expect(rows.queryByRole("button", { name: "Registrar pago" })).toBeNull();
    expect(screen.queryByRole("button", { name: "WhatsApp" })).toBeNull();
    expect(screen.queryByText("Contactos")).toBeNull();
  });

  it("shows the Freeze on its own white card", async () => {
    const startsOn = civilIn(2);
    const endsOn = civilIn(4);
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () =>
        jsonResponse({
          ...overview,
          subscription: {
            ...overview.subscription,
            freeze: { id: "freeze-1", state: "approved", startsOn, endsOn },
          },
        }),
    });

    const row = screen.getByTestId("client-freeze-row");
    expect(row).toHaveStyle({ backgroundColor: "transparent", borderRadius: 0 });
    expect(
      within(row).getByText(
        `En pausa del ${formatListDate(startsOn)} al ${formatListDate(endsOn)}`,
      ),
    ).toBeOnTheScreen();
    expect(within(row).getByText("Aprobada")).toBeOnTheScreen();
    expect(
      within(row).getByTestId("glyph-circlePause", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });
  // The Coordinator's contact actions and «Contactos» card: coordinator/client-contacts-screen.spec.tsx.
});

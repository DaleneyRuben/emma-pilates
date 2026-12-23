import type { UnreachedClientDto } from "@pilates/api-contracts";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react-native";
import { Dimensions, Linking } from "react-native";

import App from "../../App";
import { sessionDetail } from "../assistant/assistant-fixtures";
import { administrator, classRosterRoutes } from "../schedule/class-roster-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const client = (
  name: string,
  phone: string | null,
  more: Partial<UnreachedClientDto> = {},
): UnreachedClientDto => ({ clientId: name, guest: false, name, phone, photo: null, ...more });

async function cancelClass(answer: Record<string, unknown>) {
  // The server no longer finds a class once it is cancelled.
  let cancelled = false;
  await render(
    <App
      runtime={createStaffRuntime(
        routeFetcher(
          classRosterRoutes(administrator, {
            "/api/v1/sessions/session-1": () =>
              cancelled ? jsonResponse({ code: "not_found" }, 404) : jsonResponse(sessionDetail),
            "POST /api/v1/administrator/sessions/session-1/cancel": () => {
              cancelled = true;
              return jsonResponse(answer, 201);
            },
          }),
        ),
        "administrator",
      )}
    />,
  );
  await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
  await fireEvent.press(await screen.findByTestId("schedule-session-session-1"));
  await fireEvent.press(await screen.findByRole("button", { name: "Cancelar esta clase" }));
  expect(await screen.findByText("A cada una le queda el aviso en su app")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar clase" }));
  expect(await screen.findByText("Clase cancelada")).toBeOnTheScreen();
}

// Idea 7 (owner, 2026-12-23), boards E7: whom to write to after cancelling.
describe("Clase cancelada: the clients whose phone gets no notice", () => {
  beforeEach(() => {
    jest.spyOn(Linking, "openURL").mockResolvedValue(true);
  });
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("lists each one with her phone and opens WhatsApp with the message written", async () => {
    await cancelClass({
      affectedBookings: 6,
      unreachedClients: [
        client("Carla Mendoza", "+591 70077007"),
        client("Rosa Quiroga", "+591 70061234", { guest: true }),
      ],
    });

    expect(
      screen.getByText("Carla y Rosa no reciben avisos en el teléfono. Escríbeles."),
    ).toBeOnTheScreen();
    expect(screen.getByText("+591 70077007")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "WhatsApp a Carla Mendoza" }));
    const [href] = jest.mocked(Linking.openURL).mock.calls[0] ?? [""];
    const message = decodeURIComponent(href.split("?text=")[1] ?? "");
    expect(href.split("?")[0]).toBe("https://wa.me/59170077007");
    expect(message).toMatch(/^Hola, Carla\. Te escribimos de Emma Pilates Studio\. Cancelamos/);
    expect(message).toMatch(/ y ya está de vuelta en tu plan\.$/);

    await fireEvent.press(screen.getByRole("button", { name: "WhatsApp a Rosa Quiroga" }));
    expect(decodeURIComponent(jest.mocked(Linking.openURL).mock.calls[1]?.[0] ?? "")).toMatch(
      /Tu clase de invitada sigue disponible\.$/,
    );
    // She stays on the list until «Listo».
    expect(screen.getByRole("button", { name: "Listo" })).toBeOnTheScreen();
  });

  it("names a phone it cannot write to, without a button", async () => {
    await cancelClass({
      affectedBookings: 6,
      unreachedClients: [client("Carla Mendoza", "7006"), client("Rosa Quiroga", null)],
    });

    const row = (name: string) => within(screen.getByTestId(`unreached-client-${name}`));
    expect(row("Carla Mendoza").getByText("Celular incompleto")).toBeOnTheScreen();
    expect(row("Rosa Quiroga").getByText("Sin teléfono")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^WhatsApp a/ })).toBeNull();
  });

  it("shows no list and claims nobody was told when an older server does not say", async () => {
    await cancelClass({ affectedBookings: 6 });

    expect(screen.getByText("Cada clienta recuperó su clase.")).toBeOnTheScreen();
    expect(screen.queryByText(/Avisamos/)).toBeNull();
    expect(screen.queryByTestId(/^unreached-client-/)).toBeNull();
  });

  it("shows the list on a tablet too", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1366, height: 1024, scale: 2, fontScale: 1 });
    await cancelClass({
      affectedBookings: 6,
      unreachedClients: [client("Carla Mendoza", "+591 70077007")],
    });

    expect(screen.getByRole("button", { name: "WhatsApp a Carla Mendoza" })).toBeOnTheScreen();
  });
});

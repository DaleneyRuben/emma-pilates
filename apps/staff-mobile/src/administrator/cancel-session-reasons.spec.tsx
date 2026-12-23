import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import {
  administrator as rosterAdministrator,
  classRosterRoutes,
} from "../schedule/class-roster-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const administrator = {
  id: "staff-2",
  name: "Paola Mendoza",
  email: "paola.mendoza@example.com",
  phone: null,
  role: "administrator",
  branches: [],
};
const startsAt = new Date(Date.now() + 5 * 3_600_000);
const empty = {
  id: "session-9",
  branchId: "branch-centro",
  classTypeId: "class-reformer",
  trainerStaffMemberId: "trainer-1",
  classTypeName: "Reformer Principiante",
  trainerName: "Daniela Ortiz",
  startsAt: startsAt.toISOString(),
  endsAt: new Date(startsAt.getTime() + 3_600_000).toISOString(),
  capacity: 8,
  bookedCount: 0,
  availableSeats: 8,
  waitlistCount: 0,
};

async function openEmptySession(answer: () => Response) {
  const screen = await render(
    <App
      runtime={createStaffRuntime(
        routeFetcher({
          "/api/v1/staff-members/current": () => jsonResponse(administrator),
          "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
          "/api/v1/administrator/payments/pending": () => jsonResponse([]),
          "/api/v1/administrator/freezes": () => jsonResponse([]),
          "/api/v1/branches": () =>
            jsonResponse([{ id: "branch-centro", name: "Centro", address: "Calle 1" }]),
          "/api/v1/class-types": () => jsonResponse([]),
          "/api/v1/sessions": () => jsonResponse([empty]),
          "POST /api/v1/administrator/sessions/session-9/cancel": answer,
        }),
        "administrator",
      )}
    />,
  );
  // E-D01 (owner, 2026-11-28): «Cancelar una clase» lives in Horario only.
  await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Cancelar una clase" })).toBeOnTheScreen(),
  );
  await fireEvent.press(screen.getByRole("button", { name: "Cancelar una clase" }));
  await fireEvent.press(await screen.findByRole("button", { name: /^Reformer Principiante/ }));
  await waitFor(() => expect(screen.getByLabelText("Cancelar clase")).toBeOnTheScreen());
  return screen;
}

// Walkthrough 24: an empty class can be cancelled, and a refusal says why.
describe("Cancelar clase (S14) without bookings and its refusals", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("cancels a class with no bookings after the short confirmation", async () => {
    const screen = await openEmptySession(() => jsonResponse({ affectedBookings: 0 }));

    // Redesign E-D14a: «0/8 reservas».
    expect(screen.getByText("0/8 reservas")).toBeOnTheScreen();
    // Redesign round 2 (E-D14a): the notice alone, no «La clase no tiene reservas.»;
    // no «Volver» in the body.
    expect(screen.getByText("No se puede deshacer.")).toBeOnTheScreen();
    expect(screen.queryByText(/La clase no tiene reservas/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Volver" })).toBeNull();
    // E-D14a: the notice is the kit aviso with its rosa 200 rule.
    expect(screen.getByTestId("cancel-session-notice")).toHaveStyle({
      borderColor: "#DABDB8",
      borderWidth: 1,
    });
    expect(screen.queryByText("Qué va a pasar")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar clase" }));
    await waitFor(() => expect(screen.getByText("Clase cancelada")).toBeOnTheScreen());
    // E-D15a: no line under the title, then a solid «Listo».
    expect(screen.queryByText("La clase no tenía reservas.")).toBeNull();
    expect(screen.queryByText(/recuperó su clase/)).toBeNull();
    // Audit SC-18 (E-D15): the Clase / Fecha summary in compacto keys.
    expect(screen.getByText("Clase")).toHaveStyle({ fontSize: 14 });
    expect(screen.getByRole("button", { name: "Listo" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Volver a las clases" })).toBeNull();
  });

  it.each([
    ["session_not_cancellable", "Esta clase ya empezó o ya está cancelada."],
    ["session_has_no_bookings", "El servidor todavía no deja cancelar una clase sin reservas."],
    ["booking_access_denied", "Tu cuenta no puede cancelar clases."],
  ])("names the reason for %s", async (code, message) => {
    const screen = await openEmptySession(() => jsonResponse({ code }, 409));

    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar clase" }));
    // Redesign round 2 (E-D14d): the refusal in a red notice box (§7b).
    expect(await screen.findByText(message)).toHaveStyle({ color: "#A04640" });
    expect(screen.getByTestId("cancel-session-failure")).toHaveStyle({
      borderColor: "#A04640",
      borderWidth: 1,
    });
    expect(screen.queryByText(/Inténtalo de nuevo/)).toBeNull();
  });

  it("says a lost connection in the red notice box (E-D14d)", async () => {
    const screen = await openEmptySession(() => {
      throw new TypeError("Network request failed");
    });

    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar clase" }));
    expect(
      await screen.findByText(
        "No hay conexión con el estudio. Revisa tu internet e inténtalo de nuevo.",
      ),
    ).toHaveStyle({ color: "#A04640" });
  });

  // P0C's `{sessionId}` param (E-H12 «Cancelar esta clase»): the class loads by its id.
  it("loads the class by its id when it comes from a class roster", async () => {
    const cancelled = jest.fn(() => jsonResponse({ affectedBookings: 6 }, 201));
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher(
            classRosterRoutes(rosterAdministrator, {
              "POST /api/v1/administrator/sessions/session-1/cancel": cancelled,
            }),
          ),
          "administrator",
        )}
      />,
    );
    await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
    await fireEvent.press(await screen.findByTestId("schedule-session-session-1"));
    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar esta clase" }));

    expect(await screen.findByText("Se cancelan las 6 reservas")).toBeOnTheScreen();
    expect(screen.getByText("Emma Vargas · Centro")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar clase" }));
    expect(await screen.findByText("Cada clienta recuperó su clase.")).toBeOnTheScreen();
    expect(cancelled).toHaveBeenCalled();
  });
});

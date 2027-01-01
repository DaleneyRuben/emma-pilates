import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import {
  addCivilDays,
  boliviaCivilDate,
  civilDateRange,
  clearMobileQueryCache,
} from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const today = boliviaCivilDate(new Date());
const tomorrow = addCivilDays(today, 1);
const startsAt = `${tomorrow}T14:00:00.000Z`;
const endsAt = `${tomorrow}T14:50:00.000Z`;
const branch = { id: "branch-centro", name: "Centro", address: "Calle Ayacucho 245" };
const classType = { id: "class-mat", name: "Mat Pilates", description: "", durationMinutes: 50 };
const session = {
  id: "session-1",
  branchId: branch.id,
  classTypeId: classType.id,
  trainerStaffMemberId: "trainer-1",
  classTypeName: classType.name,
  trainerName: "Daniela Ortiz",
  startsAt,
  endsAt,
  capacity: 14,
  bookedCount: 0,
  availableSeats: 14,
  waitlistCount: 0,
};
const booked = {
  kind: "booking",
  bookingId: "booking-1",
  subscriptionId: "guest-pass",
  sessionId: session.id,
  classTypeName: classType.name,
  trainerName: "Daniela Ortiz",
  branchName: branch.name,
  startsAt,
  endsAt,
};
const { from, until } = civilDateRange(tomorrow);

/** She reads an empty list, books her free class, and `after` answers the list from then on. */
async function bookHerFreeClass(after: () => Response | Promise<Response>) {
  let used = false;
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () =>
      jsonResponse({
        id: "client-1",
        name: "Gilian Tejada",
        email: "gilian@example.com",
        phone: null,
        referralCode: "REF-GILIAN",
      }),
    "/api/v1/clients/current/subscription": () =>
      jsonResponse({
        status: "active",
        subscription: {
          id: "guest-pass",
          planName: "Pase de invitada",
          originalClassAllowance: 1,
          remainingClassAllowance: used ? 0 : 1,
          startsOn: today,
          endsOn: addCivilDays(today, 29),
          guestPass: { usedClassStartsAt: used ? startsAt : null },
        },
      }),
    "/api/v1/branches": () => jsonResponse([branch]),
    "/api/v1/class-types": () => jsonResponse([classType]),
    [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100`]:
      () => jsonResponse([session]),
    "/api/v1/sessions/session-1": () =>
      jsonResponse({ ...session, branch, classType, yourBooking: null }),
    "POST /api/v1/sessions/session-1/bookings": () => {
      used = true;
      return jsonResponse({ id: "booking-1", subscriptionId: "guest-pass" }, 201);
    },
    "/api/v1/bookings": (() => (used ? after() : jsonResponse([]))) as () => Response,
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await screen.findByTestId("home-guest-pass-card", {}, { timeout: 10_000 });
  await fireEvent.press(screen.getByRole("tab", { name: /^Reservar$/ }));
  await fireEvent.press(await screen.findByTestId(`browse-day-${tomorrow}`));
  await fireEvent.press(await screen.findByRole("button", { name: /^Mat Pilates \d/ }));
  const book = await screen.findByRole("button", { name: "Reservar esta clase" });
  await waitFor(() => expect(book).toBeEnabled());
  await fireEvent.press(book);
  return screen;
}

// The Pass names the class before the saved list does: that is not a used class.
describe("a guest who just booked her free class", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("sees that class on Inicio", async () => {
    const screen = await bookHerFreeClass(() => jsonResponse([booked]));
    await screen.findByText("Reserva confirmada");

    await fireEvent.press(screen.getByRole("tab", { name: /^Inicio$/ }));

    expect(await screen.findByTestId("home-next-class-link")).toBeOnTheScreen();
    expect(screen.queryByText("Clase de invitada usada")).toBeNull();
  });

  it("waits for the new list before Inicio says anything of the class", async () => {
    const waiting: ((response: Response) => void)[] = [];
    const screen = await bookHerFreeClass(() => new Promise((resolve) => waiting.push(resolve)));
    await waitFor(() => expect(screen.getByRole("tab", { name: /^Inicio$/ })).toBeOnTheScreen());
    await fireEvent.press(screen.getByRole("tab", { name: /^Inicio$/ }));

    expect(await screen.findByLabelText("Cargando inicio")).toBeOnTheScreen();
    expect(screen.queryByText("Clase de invitada usada")).toBeNull();
    await act(async () => {
      for (const answer of waiting.splice(0)) answer(jsonResponse([booked]));
    });
    // The booking's own reads end here too: one left waiting gives up 1.5 s
    // later and writes this used Pass into the next test.
    await screen.findByText("Reserva confirmada");
    await fireEvent.press(screen.getByRole("tab", { name: /^Inicio$/ }));
    expect(await screen.findByTestId("home-next-class-link")).toBeOnTheScreen();
  });

  it.each([
    ["the server fails", () => jsonResponse({}, 500)],
    [
      "the connection is lost",
      () => {
        throw new TypeError("Network request failed");
      },
    ],
  ])("never reads that it was used when %s", async (_name, after) => {
    const screen = await bookHerFreeClass(after);
    await screen.findByText("Reserva confirmada");

    await fireEvent.press(screen.getByRole("tab", { name: /^Inicio$/ }));

    expect(await screen.findByText("No pudimos cargar tus reservas.")).toBeOnTheScreen();
    expect(screen.queryByText("Clase de invitada usada")).toBeNull();
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
  });
});

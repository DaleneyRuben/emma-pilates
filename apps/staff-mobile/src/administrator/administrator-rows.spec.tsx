import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, civilDateRange, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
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
const minute = 60_000;
const hour = 60 * minute;
const carla = {
  id: "payment-1",
  clientName: "Carla Mendoza",
  planName: "Paquete de 8 clases",
  amountDueCentavos: 56_000,
  submittedAt: new Date(Date.now() - 20 * minute).toISOString(),
  receiptAvailable: true,
};
const today = boliviaCivilDate(new Date());
const { from, until } = civilDateRange(today);
const startsAt = new Date(Date.now() + 3 * hour);
const session = {
  id: "session-1",
  branchId: "branch-centro",
  classTypeId: "class-reformer",
  trainerStaffMemberId: "trainer-1",
  classTypeName: "Reformer Pilates",
  trainerName: "Emma Vargas",
  startsAt: startsAt.toISOString(),
  endsAt: new Date(startsAt.getTime() + 50 * minute).toISOString(),
  capacity: 12,
  bookedCount: 6,
  availableSeats: 6,
  waitlistCount: 0,
};

async function openPayments(sessions = [session]) {
  const screen = await render(
    <App
      runtime={createStaffRuntime(
        routeFetcher({
          "/api/v1/staff-members/current": () => jsonResponse(administrator),
          "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
          "/api/v1/administrator/payments/pending": () => jsonResponse([carla]),
          "/api/v1/branches": () =>
            jsonResponse([{ id: "branch-centro", name: "Centro", address: "Calle Ayacucho 245" }]),
          "/api/v1/class-types": () =>
            jsonResponse([
              {
                id: "class-reformer",
                name: "Reformer Pilates",
                description: "",
                durationMinutes: 50,
              },
            ]),
          [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`]:
            () => jsonResponse(sessions),
        }),
        "administrator",
      )}
    />,
  );
  return screen;
}

// E-D01: the payments to confirm open from the block on the home.
async function openPendingList(sessions = [session]) {
  const screen = await openPayments(sessions);
  await fireEvent.press(
    await screen.findByTestId("administrator-home-to-confirm", {}, { timeout: 10_000 }),
  );
  await waitFor(() => {
    expect(screen.getByText("Carla Mendoza")).toBeOnTheScreen();
  });
  return screen;
}

// MOB-042: S11's payment card and S13's Session card as their frames draw them.
describe("Administrator rows", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // v2 S11: a person row in a Lino group, the amount in Lora 18.
  it("draws the payment as a person row with its amount", async () => {
    const screen = await openPendingList();

    // FIX-089 (ListaC): bold Crema initials on a Palo de rosa circle.
    expect(screen.getByText("CM")).toHaveStyle({
      color: "#4A4A4A",
      fontFamily: "FiraSans_600SemiBold",
    });
    expect(screen.getByText("Carla Mendoza")).toHaveStyle({ color: "#4A4A4A", fontSize: 16 });
    expect(screen.getByText("Paquete de 8 clases · hace 20 min")).toHaveStyle({
      color: "#4A4A4A",
      fontSize: 14,
    });
    // Rosa Emma (E-D01): the total leads as the hero, so the row's own amount is read in its row.
    const row = within(screen.getByRole("button", { name: /^Confirmar pago de Carla Mendoza/ }));
    // A screen reader hears the whole row, not only her name.
    expect(screen.getByTestId("pending-payment-payment-1")).toHaveProp(
      "accessibilityLabel",
      "Confirmar pago de Carla Mendoza, Paquete de 8 clases, hace 20 min, Bs 560",
    );
    // Audit SC-11 (E-D02a): the row's amount in Lora 18.
    expect(row.getByText("Bs 560")).toHaveStyle({
      fontFamily: "CrimsonPro_600SemiBold",
      fontSize: 20,
    });
  });

  // FIX-089 (ClaseE): today's next class leads as the hero, the others are
  // the shared class row; bookings read as places, no pill.
  it("draws each class to cancel with its places, today's next as the hero", async () => {
    const empty = { ...session, id: "session-empty", bookedCount: 0, availableSeats: 12 };
    const screen = await openPayments([session, empty]);

    // E-D01: «Cancelar una clase» lives in Horario only.
    await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar una clase" }));
    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: /^Reformer Pilates \d/ })).toHaveLength(2);
    });
    const cards = screen
      .getAllByRole("button", { name: /^Reformer Pilates \d/ })
      .map((card) => within(card));
    expect(cards[0].getByText(/ · Reformer Pilates$/)).toHaveStyle({ color: "#6A4643" });
    expect(cards[0].getByText("6/12 reservas")).toBeOnTheScreen();
    expect(screen.getByTestId("next-class-hero")).toBeOnTheScreen();
    // E-D12a (redesign round 2): with one branch in the filters the detail
    // is the trainer after the person icon; an 18 pt white chevron follows
    // the places label (audit SC-13).
    const hidden = { includeHiddenElements: true };
    expect(cards[0].getByTestId("glyph-person", hidden)).toBeOnTheScreen();
    expect(cards[0].queryByTestId("glyph-pin", hidden)).toBeNull();
    const chevron = cards[0].getByTestId("hero-places-chevron", hidden);
    expect(chevron).toHaveProp("stroke", "#6A4643");
    expect(chevron).toHaveProp("width", 18);
    expect(cards[1].getByText("Reformer Pilates")).toHaveStyle({ fontSize: 14 });
    expect(cards[1].getByText("Emma Vargas")).toHaveStyle({ color: "#4A4A4A", fontSize: 14 });
    expect(cards[1].getByText("0/12 reservas")).toHaveStyle({ fontFamily: "FiraSans_500Medium" });
    // A screen reader hears the trainer and the bookings the row shows.
    const labels = screen
      .getAllByRole("button", { name: /^Reformer Pilates \d/ })
      .map((card) => String(card.props.accessibilityLabel));
    expect(labels[0]).toMatch(/, Emma Vargas, 6\/12 reservas, /);
    expect(labels[1]).toMatch(/, Emma Vargas, 0\/12 reservas$/);
    expect(screen.queryByTestId("exception-pill")).toBeNull();
    expect(screen.getByTestId("class-list")).toBeOnTheScreen();
  });
});

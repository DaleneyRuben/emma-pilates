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
const yesterdayAt1940 = `${boliviaCivilDate(new Date(Date.now() - 24 * hour))}T23:40:00.000Z`;
const twentyMinutesAgo = new Date(Date.now() - 20 * minute).toISOString();

const carla = {
  id: "payment-1",
  clientName: "Carla Mendoza",
  planName: "Paquete de 8 clases",
  amountDueCentavos: 56_000,
  submittedAt: yesterdayAt1940,
  receiptAvailable: true,
};
const andrea = {
  id: "payment-2",
  clientName: "Andrea Roca",
  planName: "Paquete de 12 clases",
  amountDueCentavos: 78_000,
  submittedAt: twentyMinutesAgo,
  receiptAvailable: true,
};

const review = (payment: typeof carla, state = "pending") => ({
  id: payment.id,
  method: "transfer",
  state,
  planId: "plan-1",
  planName: payment.planName,
  durationDays: 30,
  durationMonths: 1,
  classAllowance: 8,
  planPriceCentavos: payment.amountDueCentavos,
  creditAppliedCentavos: 0,
  amountDueCentavos: payment.amountDueCentavos,
  submittedAt: payment.submittedAt,
  decidedAt: null,
  rejectionReason: null,
  subscriptionId: null,
  clientName: payment.clientName,
  receipt: { imageAssetId: "asset-1", mediaType: "image/png" },
  receiptUrl: `/api/v1/administrator/payments/${payment.id}/receipt`,
});

// A PNG signature followed by an IHDR chunk, so the thumbnail can read its own ratio.
function pngHeader(width: number, height: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(33);
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

const pngBytes = pngHeader(420, 600);
const receiptResponse = () =>
  new Response(pngBytes, { headers: { "Content-Type": "image/png" }, status: 200 });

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

function administratorRoutes(pending: () => unknown[]) {
  return {
    "/api/v1/staff-members/current": () => jsonResponse(administrator),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/administrator/payments/pending": () => jsonResponse(pending()),
    "/api/v1/administrator/payments/payment-1": () => jsonResponse(review(carla)),
    "/api/v1/administrator/payments/payment-2": () => jsonResponse(review(andrea)),
    "/api/v1/administrator/payments/payment-1/receipt": receiptResponse,
    "/api/v1/administrator/payments/payment-2/receipt": receiptResponse,
    "/api/v1/branches": () =>
      jsonResponse([
        { id: "branch-centro", name: "Centro", address: "Calle Ayacucho 245" },
        { id: "branch-urubo", name: "Urubó", address: "Condominio Los Tajibos" },
      ]),
    "/api/v1/class-types": () =>
      jsonResponse([
        {
          id: "class-reformer",
          name: "Reformer Pilates",
          description: "",
          durationMinutes: 50,
        },
        { id: "class-mat", name: "Mat Pilates", description: "", durationMinutes: 50 },
      ]),
  };
}

async function openPendingPayments(routes: Parameters<typeof routeFetcher>[0]) {
  const screen = await render(
    <App runtime={createStaffRuntime(routeFetcher(routes), "administrator")} />,
  );
  await screen.findByRole("header", { name: "Inicio" }, { timeout: 10_000 });
  return screen;
}

describe("Administrator Session cancellation", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("finds a Session by Branch, day, and Class Type and cancels it with a receipt of the consequences", async () => {
    const cancelled = jest.fn();
    let sessions = [session];
    const screen = await openPendingPayments({
      ...administratorRoutes(() => []),
      [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`]:
        () => jsonResponse(sessions),
      "POST /api/v1/administrator/sessions/session-1/cancel": () => {
        cancelled();
        sessions = [];
        return jsonResponse({ affectedBookings: 6 }, 201);
      },
    });

    // E-D01: «Cancelar una clase» lives in Horario only.
    await fireEvent.press(screen.getByTestId("tab-schedule"));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Cancelar una clase" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Cancelar una clase" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Cancelar una clase")).toBeOnTheScreen();
    });
    await waitFor(() => {
      // The picker pill and the Session row both name the Branch.
      expect(screen.getAllByText("Centro").length).toBeGreaterThan(0);
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    });
    // Today's only class leads as the hero (ClaseE), the Trainer as its detail
    // (E-D12a: the one branch is in the filters).
    expect(screen.getByText("Emma Vargas")).toBeOnTheScreen();
    expect(screen.getByText("6/12 reservas")).toBeOnTheScreen();
    expect(screen.getByText(/ · 1 clase$/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Mat Pilates" }));
    await waitFor(() => {
      expect(screen.getByText("Hoy no hay Mat Pilates")).toBeOnTheScreen();
    });
    // E-D13c: no «Prueba otro día…» under it.
    expect(screen.queryByText("Prueba otro día o mira todas las clases de este día.")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Ver todas las clases" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    });

    await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    await waitFor(() => {
      expect(screen.getByLabelText("Cancelar clase")).toBeOnTheScreen();
    });
    // v2 S14: what happens as rows, and a warning row instead of the amber block.
    expect(screen.getByText("Se cancelan las 6 reservas")).toBeOnTheScreen();
    // Redesign round 2 (E-D14): the short consequences and the notice.
    expect(screen.getByText("Cada clienta recupera su clase")).toBeOnTheScreen();
    expect(screen.getByText("A cada una le queda el aviso en su app")).toBeOnTheScreen();
    expect(screen.getByText("No se puede deshacer.")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar clase" }));
    await waitFor(() => {
      expect(cancelled).toHaveBeenCalled();
      expect(screen.getByText("Clase cancelada")).toBeOnTheScreen();
    });
    // Board E-D15: the white resultado card with the check on a 56 pt rosa 100 disc.
    expect(screen.getByTestId("cancel-session-done")).toHaveStyle({
      backgroundColor: "transparent",
      borderRadius: 0,
      // Audit SC-04 (E-D15, E-D15a, E-D15b): 22 over and under, its blocks 8 apart.
      gap: 8,
      paddingBottom: 22,
      paddingHorizontal: 0,
      paddingTop: 22,
    });
    expect(
      within(screen.getByTestId("cancel-session-done")).getByTestId("state-screen-disc", {
        includeHiddenElements: true,
      }),
    ).toHaveStyle({
      backgroundColor: "#EFE1DD",
      height: 56,
      width: 56,
    });
    expect(screen.getByText("Cada clienta recuperó su clase.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Listo" }));
    await waitFor(() => {
      expect(screen.getByText("Hoy no hay clases para cancelar")).toBeOnTheScreen();
    });
    // Redesign round 2 (E-D13): the empty day is its title and its one link.
    expect(screen.queryByText("Elige otro día o una fecha más adelante.")).toBeNull();
  });

  it("searches every Branch at once and names the Branch on each Session", async () => {
    const screen = await openPendingPayments({
      ...administratorRoutes(() => []),
      [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`]:
        () => jsonResponse([session]),
      "/api/v1/administrator/sessions": () =>
        jsonResponse([
          { ...session, branchName: "Centro" },
          {
            ...session,
            id: "session-2",
            branchId: "branch-urubo",
            branchName: "Urubó",
            classTypeName: "Mat Pilates",
          },
        ]),
    });

    // E-D01: «Cancelar una clase» lives in Horario only.
    await fireEvent.press(screen.getByTestId("tab-schedule"));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Cancelar una clase" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Cancelar una clase" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Sucursal: Centro" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Sucursal: Centro" }));
    await fireEvent.press(screen.getByRole("button", { name: "Todas las sucursales" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Mat Pilates \d.* · Urubó, / })).toBeOnTheScreen();
    });
    expect(
      screen.getByRole("button", { name: "Sucursal: Todas las sucursales" }),
    ).toBeOnTheScreen();
    expect(screen.getByText(/ · 2 clases$/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: /^Mat Pilates \d.* · Urubó, / }));
    await waitFor(() => {
      expect(screen.getByLabelText("Cancelar clase")).toBeOnTheScreen();
    });
    expect(screen.getByText(/Urubó/)).toBeOnTheScreen();
  });
});

import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, civilDateRange, clearMobileQueryCache } from "@pilates/mobile-core";

import { SafeAreaView } from "react-native-safe-area-context";

import App from "../../App";
import { createStaffRuntime, jsonResponse, openToConfirm, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

type RenderedNode = { parent: RenderedNode | null; type: unknown };

const isInsideSafeArea = (element: RenderedNode): boolean => {
  let current = element.parent;
  while (current !== null) {
    if (current.type === SafeAreaView || current.type === "RNCSafeAreaView") {
      return true;
    }
    current = current.parent;
  }
  return false;
};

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

describe("Administrator payments and Session cancellation", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("lists pending transfers, reviews one with its receipt, and confirms it", async () => {
    let pending = [carla, andrea];
    const confirmed = jest.fn();
    const screen = await openPendingPayments({
      ...administratorRoutes(() => pending),
      "POST /api/v1/administrator/payments/payment-1/confirm": () => {
        confirmed();
        pending = [andrea];
        return jsonResponse({ ...review(carla, "confirmed"), decidedAt: twentyMinutesAgo }, 201);
      },
    });

    await openToConfirm(screen);
    await waitFor(() => {
      expect(screen.getByText("Carla Mendoza")).toBeOnTheScreen();
    });
    // Rosa Emma (E-D01): the count and the total are the screen's one hero.
    expect(screen.getByLabelText("Por confirmar · 2 · Bs 1.340 en total")).toBeOnTheScreen();
    expect(screen.getByText("Por confirmar · 2")).toBeOnTheScreen();
    // Audit E8 (decision 6): «Por revisar» over the list, «2 pagos» at its end.
    // Follow-up 329: the selector's segment and the list's title.
    expect(screen.getAllByText("Por revisar")).toHaveLength(2);
    expect(screen.getByText("2 pagos")).toBeOnTheScreen();
    expect(screen.getByText("Bs 1.340")).toHaveStyle({
      fontFamily: "Lora_500Medium",
      fontSize: 34,
    });
    // Audit SC-10 (E-D02a): «en total» in compacto-600.
    expect(screen.getByText("en total")).toHaveStyle({
      fontFamily: "WorkSans_600SemiBold",
      fontSize: 14,
    });
    expect(screen.getByText("Paquete de 8 clases · ayer, 19:40")).toBeOnTheScreen();
    expect(screen.getByText("Bs 560")).toBeOnTheScreen();
    expect(screen.getByText("Andrea Roca")).toBeOnTheScreen();
    expect(screen.getByText(/· hace 20 minutos$/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Revisar pago de Carla Mendoza" }));

    await waitFor(() => {
      expect(screen.getByText("Monto a verificar")).toBeOnTheScreen();
    });
    expect(screen.getByText("Carla Mendoza · Paquete de 8 clases")).toBeOnTheScreen();
    // Audit E7 (rule 1): the back control names the list it opened from.
    expect(screen.getByRole("button", { name: "Volver a Pagos pendientes" })).toBeOnTheScreen();
    expect(screen.getByText("Bs 560")).toBeOnTheScreen();
    expect(screen.getByText("Pendiente")).toHaveStyle({ fontFamily: "WorkSans_700Bold" });
    // v2 S12: the amount on the hero, the transfer and its time as rows.
    expect(screen.getByText("Bs 560")).toHaveStyle({ fontSize: 34 });
    expect(screen.getByText("Transferencia")).toBeOnTheScreen();
    expect(screen.getByText(/^Enviado el \S+ \d+ \S+ · 19:40$/)).toBeOnTheScreen();
    expect(screen.getByText("Comprobante")).toBeOnTheScreen();
    await waitFor(() => {
      expect(screen.getByLabelText("Comprobante de transferencia")).toBeOnTheScreen();
    });
    // Follow-up 325: the receipt sits whole («contain») in its fixed 320 pt box,
    // so the screen does not move when it arrives.
    expect(screen.getByTestId("receipt-frame")).toHaveStyle({ height: 320, width: "100%" });
    expect(screen.getByLabelText("Comprobante de transferencia")).toHaveProp(
      "resizeMode",
      "contain",
    );

    await fireEvent.press(screen.getByRole("button", { name: "Ampliar" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Comprobante ampliado")).toBeOnTheScreen();
    });
    expect(isInsideSafeArea(screen.getByRole("button", { name: "Cerrar" }))).toBe(true);
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    await waitFor(() => {
      expect(screen.queryByLabelText("Comprobante ampliado")).not.toBeOnTheScreen();
    });

    await fireEvent.press(screen.getByRole("button", { name: "Confirmar pago" }));

    await waitFor(() => {
      expect(confirmed).toHaveBeenCalled();
      expect(screen.getByText("Pago confirmado")).toBeOnTheScreen();
    });
    // E-D03 in the new mould: back on the home, whose block counts one less.
    await waitFor(() => {
      expect(screen.getByLabelText("Por confirmar · 1 · Bs 780 en total")).toBeOnTheScreen();
    });
    expect(screen.queryByText("Carla Mendoza")).not.toBeOnTheScreen();
    // Follow-up 225 §7: the toast stays until its × closes it.
    expect(screen.getByText("Pago confirmado")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar aviso" }));
    await waitFor(() => expect(screen.queryByText("Pago confirmado")).toBeNull());
    expect(screen.getByLabelText(/ · Bs 780 en total$/)).toBeOnTheScreen();
  });

  it("requires a reason to reject and shows the calm empty state afterwards", async () => {
    let pending = [andrea];
    const rejected = jest.fn();
    const screen = await openPendingPayments({
      ...administratorRoutes(() => pending),
      "POST /api/v1/administrator/payments/payment-2/reject": (init) => {
        rejected(JSON.parse(String(init?.body)));
        pending = [];
        return jsonResponse(
          {
            ...review(andrea, "rejected"),
            decidedAt: twentyMinutesAgo,
            rejectionReason: "El monto no coincide con la transferencia recibida.",
          },
          201,
        );
      },
    });

    await openToConfirm(screen);
    await waitFor(() => {
      expect(screen.getByText("Andrea Roca")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Revisar pago de Andrea Roca" }));
    await waitFor(() => {
      expect(screen.getByText("Monto a verificar")).toBeOnTheScreen();
    });

    expect(screen.queryByText("Motivo del rechazo")).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Rechazar" }));
    expect(screen.getByText("Motivo del rechazo")).toBeOnTheScreen();
    expect(
      screen.getByText("El plan no se activa hasta que envíe un comprobante válido."),
    ).toBeOnTheScreen();
    expect(
      screen.getByText("La clienta verá este mensaje para corregir y volver a enviar."),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Confirmar rechazo" })).toBeDisabled();

    await fireEvent.changeText(
      screen.getByLabelText("Motivo del rechazo"),
      "El monto no coincide con la transferencia recibida.",
    );
    expect(screen.getByRole("button", { name: "Confirmar rechazo" })).toBeEnabled();
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar rechazo" }));

    await waitFor(() => {
      expect(rejected).toHaveBeenCalledWith({
        reason: "El monto no coincide con la transferencia recibida.",
      });
      expect(screen.getByText("Pago rechazado")).toBeOnTheScreen();
    });
    await waitFor(() => {
      expect(screen.getByText("Todo al día")).toBeOnTheScreen();
    });
    expect(screen.getByText("No hay pagos por confirmar")).toBeOnTheScreen();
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
    expect(screen.getByText("Esto no se puede deshacer.")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar clase" }));
    await waitFor(() => {
      expect(cancelled).toHaveBeenCalled();
      expect(screen.getByText("Clase cancelada")).toBeOnTheScreen();
    });
    // Board E-D15: the white resultado card with the check on a 56 pt rosa 100 disc.
    expect(screen.getByTestId("cancel-session-done")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderRadius: 20,
      // Audit SC-04 (E-D15, E-D15a, E-D15b): the card is 22/18, its blocks 8 apart.
      gap: 8,
      paddingBottom: 22,
      paddingHorizontal: 18,
      paddingTop: 22,
    });
    expect(
      within(screen.getByTestId("cancel-session-done")).getByTestId("state-screen-disc", {
        includeHiddenElements: true,
      }),
    ).toHaveStyle({
      backgroundColor: "#F9E7DF",
      height: 56,
      width: 56,
    });
    expect(
      screen.getByText("Avisamos a las 6 clientas y cada una recuperó su clase."),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Volver a las clases" }));
    await waitFor(() => {
      expect(screen.getByText("Hoy no hay clases para cancelar")).toBeOnTheScreen();
    });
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
      expect(screen.getByRole("button", { name: /^Mat Pilates \d.* · Urubó$/ })).toBeOnTheScreen();
    });
    expect(
      screen.getByRole("button", { name: "Sucursal: Todas las sucursales" }),
    ).toBeOnTheScreen();
    expect(screen.getByText(/ · 2 clases$/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: /^Mat Pilates \d.* · Urubó$/ }));
    await waitFor(() => {
      expect(screen.getByLabelText("Cancelar clase")).toBeOnTheScreen();
    });
    expect(screen.getByText(/Urubó/)).toBeOnTheScreen();
  });
});

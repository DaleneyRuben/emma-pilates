import { fireEvent, render, within } from "@testing-library/react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import {
  baseRoutes,
  intent,
  payment,
  pickReceiptPhoto,
  plan,
  uploadRoutes,
} from "./purchase-test-support";

export type Routes = Parameters<typeof routeFetcher>[0];

export const gone = () => jsonResponse({ code: "purchase_intent_not_found" }, 404);
export const closePath = "POST /api/v1/purchase-intents/intent-1/close";
export const biggerPlan = {
  ...plan,
  classAllowance: 12,
  id: "plan-12",
  name: "Paquete de 12 clases",
  priceCentavos: 82_000,
};
export const branch = (whatsappNumbers: string[]) => ({
  address: "Calle 10 de Achumani",
  id: "branch-achumani",
  mapsUrl: null,
  name: "Achumani",
  whatsappNumbers: whatsappNumbers.map((phone) => ({ label: null, phone })),
});
export const activeSubscription = {
  status: "active",
  subscription: {
    classesRemaining: 6,
    endsOn: "2026-10-28",
    id: "subscription-1",
    planName: "Trimestral 36 clases",
    startsOn: "2026-09-28",
    totalClasses: 36,
  },
};

/** The API with her purchase open until it is closed or sent. */
export function studio(extra: Routes = {}) {
  let open = true;
  let closed = 0;
  const routes: Routes = {
    ...baseRoutes(0),
    ...uploadRoutes,
    "/api/v1/plans": () => jsonResponse([plan, biggerPlan]),
    "/api/v1/plans/plan-12": () => jsonResponse(biggerPlan),
    "/api/v1/purchase-intents/current": () => (open ? jsonResponse(intent) : gone()),
    [closePath]: () => {
      open = false;
      closed += 1;
      return new Response(null, { status: 204 });
    },
    "POST /api/v1/purchase-intents/intent-1/submit": () => {
      open = false;
      return jsonResponse(payment, 201);
    },
    "/api/v1/payments/current": () =>
      open || closed > 0 ? jsonResponse({ code: "payment_not_found" }, 404) : jsonResponse(payment),
    ...extra,
  };
  return { closed: () => closed, fetcher: routeFetcher(routes) };
}

export const openInicio = async (fetcher: typeof globalThis.fetch) => {
  const runtime = createClientRuntime(fetcher);
  const screen = await render(<App runtime={runtime} />);
  await screen.findByText("Accesos rápidos", undefined, { timeout: 10_000 });
  return Object.assign(screen, { runtime });
};
export type Screen = Awaited<ReturnType<typeof openInicio>>;

export const openPayment = async (screen: Screen) => {
  await fireEvent.press(await screen.findByTestId("home-send-receipt"));
  await screen.findByText("Pago por transferencia");
};
export const choosePhoto = async (screen: Screen) => {
  pickReceiptPhoto();
  await fireEvent.press(
    await screen.findByRole("button", { name: "Sube tu comprobante de transferencia" }),
  );
  await screen.findByText("Comprobante listo");
};
export const sheetOf = async (screen: Screen) =>
  within(await screen.findByTestId("change-plan-sheet"));
export const ended = "Se terminó el plazo para enviar tu comprobante.";

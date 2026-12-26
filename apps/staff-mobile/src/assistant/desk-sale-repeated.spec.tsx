import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import {
  assistantRoutes,
  expiredOverview,
  openLucia,
  overview,
  subscription,
} from "./assistant-fixtures";
import { forgetDeskSaleKeys } from "./desk-sale-keys";

jest.setTimeout(20_000);

let mockKeys = 0;
jest.mock("expo-crypto", () => ({
  ...jest.requireActual<object>("expo-crypto"),
  randomUUID: () => `key-${++mockKeys}`,
}));

jest.mock("./load-receipt-upload", () => ({
  loadReceiptUpload: async () => ({
    chooseTransferReceipt: async () => ({ imageAssetId: "asset-1" }),
  }),
}));

const cashPath = "POST /api/v1/assistant/clients/client-lucia/cash-payments";
const transferPath = "POST /api/v1/assistant/clients/client-lucia/transfer-payments";
const cashResult = {
  payment: {
    id: "payment-cash",
    method: "cash",
    state: "confirmed",
    planId: "plan-8",
    planName: "Paquete de 8 clases",
    durationMonths: 1,
    classAllowance: 8,
    planPriceCentavos: 56_000,
    creditAppliedCentavos: 0,
    amountDueCentavos: 56_000,
    submittedAt: "2026-09-22T20:00:00.000Z",
    decidedAt: "2026-09-22T20:00:00.000Z",
    rejectionReason: null,
    subscriptionId: "subscription-2",
  },
  subscription: null,
};
const activeOverview = {
  ...overview,
  subscription: { status: "active", subscription: { ...subscription, id: "subscription-2" } },
};
const recorded = () => jsonResponse(cashResult, 201);
const lost = (): Response => {
  throw new TypeError("Network request failed");
};

type Answer = () => Response;

// Each send takes the next answer; the keys are the ones that travelled.
async function openPayment(answers: {
  cash?: Answer[];
  transfer?: Answer[];
  overview?: () => unknown;
}) {
  const keys: (string | null)[] = [];
  const route = (left: Answer[]) => async (init?: RequestInit) => {
    keys.push(new Headers(init?.headers).get("idempotency-key"));
    return (left.shift() ?? recorded)();
  };
  const screen = await openLucia({
    ...assistantRoutes(),
    "/api/v1/assistant/clients/client-lucia": () =>
      jsonResponse(answers.overview?.() ?? expiredOverview),
    [cashPath]: route(answers.cash ?? []),
    [transferPath]: route(answers.transfer ?? []),
  });
  const choosePlan = async () => {
    await fireEvent.press(await screen.findByRole("button", { name: "Registrar pago" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));
    await fireEvent.press(await screen.findByRole("radio", { name: "Efectivo" }));
  };
  await choosePlan();
  const send = async (name: string, sends: number) => {
    await waitFor(() => expect(screen.getByRole("button", { name })).toBeEnabled());
    await fireEvent.press(screen.getByRole("button", { name }));
    await waitFor(() => expect(keys).toHaveLength(sends));
  };
  return {
    screen,
    keys,
    choosePlan,
    cash: (sends: number) => send("Confirmar Bs 560 en efectivo", sends),
    qr: (sends: number) => send("Confirmar Bs 560 por QR", sends),
  };
}

const failed = "No pudimos registrar el pago. Inténtalo de nuevo.";

// Presale fix B: the reply of a sale got lost and reception taps «Confirmar»
// again. The server knows it is the same sale only by its key.
describe("A desk sale sent again", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    forgetDeskSaleKeys();
  });

  it("keeps its key when the cash reply is lost", async () => {
    const { screen, keys, cash } = await openPayment({ cash: [lost, recorded] });

    await cash(1);
    expect(await screen.findByText(failed)).toBeOnTheScreen();
    await cash(2);

    expect(await screen.findByText("¡Pago registrado!")).toBeOnTheScreen();
    expect(keys[1]).toBe(keys[0]);
  });

  it("keeps its key when the server fails without saying what happened", async () => {
    const { screen, keys, cash } = await openPayment({
      cash: [() => jsonResponse({ code: "internal_error" }, 502), recorded],
    });

    await cash(1);
    await screen.findByText(failed);
    await cash(2);

    expect(keys[1]).toBe(keys[0]);
  });

  it("keeps its key when the QR reply is lost, and when she turns to cash", async () => {
    const { screen, keys, cash, qr } = await openPayment({
      transfer: [lost, lost],
      cash: [recorded],
    });

    await fireEvent.press(screen.getByRole("radio", { name: /^QR/ }));
    await fireEvent.press(screen.getByRole("button", { name: "Fotografiar comprobante" }));
    await screen.findByText("Comprobante listo");
    await qr(1);
    await screen.findByText("No pudimos enviar el comprobante. Inténtalo de nuevo.");
    await qr(2);
    await screen.findByText("No pudimos enviar el comprobante. Inténtalo de nuevo.");
    await fireEvent.press(screen.getByRole("radio", { name: /^Efectivo/ }));
    await cash(3);

    expect(new Set(keys).size).toBe(1);
  });

  it("keeps its key when she leaves the form and comes back", async () => {
    const { screen, keys, cash, choosePlan } = await openPayment({ cash: [lost, recorded] });

    await cash(1);
    await screen.findByText(failed);
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Elige un plan" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Volver a Lucía Fernández" }));
    await choosePlan();
    await cash(2);

    expect(keys[1]).toBe(keys[0]);
  });

  // Review: the sale had been recorded, her file says so, and what reception
  // charges now is her next plan. Under the old key the API would answer that
  // it was already recorded and nobody would charge it.
  it("gives a new sale a new key once her file shows the first one", async () => {
    let recordedMeanwhile = false;
    const { screen, keys, cash, choosePlan } = await openPayment({
      cash: [
        () => {
          recordedMeanwhile = true;
          return lost();
        },
        recorded,
      ],
      overview: () => (recordedMeanwhile ? activeOverview : expiredOverview),
    });

    await cash(1);
    await screen.findByText(failed);
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Elige un plan" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Volver a Lucía Fernández" }));
    await screen.findByText("Activa");
    await choosePlan();
    await cash(2);

    expect(keys[1]).not.toBe(keys[0]);
  });

  it("gives a new sale a new key once the first one is recorded", async () => {
    const first = await openPayment({ cash: [recorded] });
    await first.cash(1);
    await first.screen.findByText("¡Pago registrado!");
    await cleanup();
    clearMobileQueryCache();
    const second = await openPayment({ cash: [recorded] });
    await second.cash(1);

    expect(second.keys[0]).not.toBe(first.keys[0]);
  });

  it("closes the form when the server already holds the sale with other data", async () => {
    const { screen, cash } = await openPayment({
      cash: [lost, () => jsonResponse({ code: "idempotency_key_reused" }, 409)],
    });

    await cash(1);
    await screen.findByText(failed);
    await fireEvent.press(screen.getByRole("switch", { name: "Pide factura" }));
    await fireEvent.changeText(screen.getByLabelText("NIT o CI"), "1020304050");
    await fireEvent.changeText(screen.getByLabelText("Nombre o razón social"), "Estudio Ana SRL");
    await cash(2);

    expect(await screen.findByText("Este pago ya quedó registrado.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^Confirmar Bs 560/ })).toBeNull();
  });
});

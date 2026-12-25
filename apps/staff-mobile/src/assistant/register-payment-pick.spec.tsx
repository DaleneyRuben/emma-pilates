import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { brand, clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import {
  assistantRoutes,
  expiredOverview,
  openLucia,
  overview,
  planQuotes,
  subscription,
} from "./assistant-fixtures";

jest.setTimeout(20_000);

jest.mock("./load-receipt-upload", () => ({
  loadReceiptUpload: async () => ({
    chooseTransferReceipt: async () => ({ imageAssetId: "asset-1" }),
  }),
}));

const png = () =>
  new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "Content-Type": "image/png" } });

// The founder price of a 12-class Plan, as on board E3C.
const founderQuotes = {
  ...planQuotes,
  plans: [{ ...planQuotes.plans[1], priceCentavos: 69_700, listPriceCentavos: 82_000 }],
};

type Node = { children?: (Node | string)[] | null; props?: { style?: unknown } } | string | null;

function backgrounds(node: Node | Node[]): string[] {
  if (node === null || typeof node === "string") return [];
  if (Array.isArray(node)) return node.flatMap(backgrounds);
  const style = Object.assign({}, ...[node.props?.style].flat(Infinity).filter(Boolean)) as {
    backgroundColor?: string;
    height?: number;
  };
  const own =
    style.backgroundColor === undefined || style.height === 1 ? [] : [style.backgroundColor];
  return [...own, ...(node.children ?? []).flatMap((child) => backgrounds(child))];
}

async function openRegisterPayment(extra: Record<string, (init?: RequestInit) => Response> = {}) {
  const screen = await openLucia({
    ...assistantRoutes(),
    "/api/v1/assistant/clients/client-lucia": () => jsonResponse(expiredOverview),
    "/api/v1/assistant/clients/client-lucia/plan-quotes": () => jsonResponse(founderQuotes),
    "/api/v1/transfer-instructions/qr": png,
    ...extra,
  });
  await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
  await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 12 clases,/ }));
  await waitFor(() => expect(screen.getByLabelText("Registrar pago")).toBeOnTheScreen());
  return screen;
}

// Staff pick E3 C: what is collected on top, big options and one button.
describe("Registrar pago, pick E3 C", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("leads with the Client, the Plan and «A cobrar» on the 600 hero", async () => {
    const screen = await openRegisterPayment();

    const block = screen.getByTestId("payment-charge-block");
    expect(block).toHaveStyle({ backgroundColor: "#DABDB8" });
    const inside = within(block);
    expect(inside.getByText("Lucía Fernández · Paquete de 12 clases")).toBeOnTheScreen();
    expect(inside.getByText("LF")).toBeOnTheScreen();
    expect(inside.getByText("A cobrar")).toBeOnTheScreen();
    expect(inside.getByText("Bs 697")).toBeOnTheScreen();
    expect(inside.getByText("Precio · Bs 820")).toBeOnTheScreen();
    // D4, 15A: only a QR sale waits, so no «Por confirmar» tag before she chooses one.
    expect(inside.queryByText("Por confirmar")).toBeNull();
    expect(inside.getByText("Descuento · −Bs 123")).toBeOnTheScreen();
    // Audit SG-21 (E-P02): the name line in compacto-600, the price lines in compacto.
    expect(inside.getByText("Lucía Fernández · Paquete de 12 clases")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 14,
    });
    expect(inside.getByText("Descuento · −Bs 123")).toHaveStyle({
      fontFamily: "FiraSans_400Regular",
      fontSize: 14,
    });
  });

  it("offers Efectivo and QR as large options with no line under them", async () => {
    const screen = await openRegisterPayment();

    const cash = screen.getByRole("radio", { name: /^Efectivo/ });
    const qr = screen.getByRole("radio", { name: /^QR/ });
    // 15A: neither is chosen on entry and the button says what is missing.
    for (const way of [cash, qr]) {
      expect(way).toHaveProp("accessibilityState", { checked: false, disabled: false });
      expect(way).toHaveStyle({ backgroundColor: brand.white, borderColor: "#C8A09D" });
    }
    expect(screen.getByRole("button", { name: "Elige cómo paga" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: /^Confirmar/ })).toBeNull();
    await fireEvent.press(cash);
    expect(screen.getByRole("radio", { name: /^Efectivo/ })).toHaveStyle({
      backgroundColor: brand.rosaProfundo,
    });
    // 344u: «Empieza» on its closed card, whose border is the line over «Pide factura».
    expect(screen.getByTestId("payment-start-days")).toHaveStyle({
      borderRadius: 20,
      paddingHorizontal: 16,
      paddingVertical: 14,
    });
    expect(screen.getByTestId("invoice-switch-block")).toHaveStyle({
      borderBottomWidth: 1,
      borderTopWidth: 0,
    });
    // E-P02: the options carry only their names, and no loose line ends the form.
    expect(screen.queryByText("Entra a la caja de hoy")).toBeNull();
    expect(screen.queryByText("Subes el comprobante")).toBeNull();
    expect(screen.queryByText(/Confirma con el efectivo en mano/)).toBeNull();
    expect(screen.getByRole("button", { name: "Confirmar Bs 697 en efectivo" })).toBeEnabled();
    // Redesign E-P02 (rules 1 and 27): back to «Elige un plan», the button ends the form.
    expect(screen.getByRole("button", { name: "Volver a Elige un plan" })).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("payment-actions")).getByRole("button", {
        name: "Confirmar Bs 697 en efectivo",
      }),
    ).toBeOnTheScreen();

    await fireEvent.press(qr);
    expect(screen.getByRole("radio", { name: /^QR/ })).toHaveStyle({
      backgroundColor: brand.rosaProfundo,
    });
    expect(screen.queryByRole("button", { name: "Confirmar Bs 697 en efectivo" })).toBeNull();
    expect(screen.getByRole("button", { name: "Confirmar Bs 697 por QR" })).toBeDisabled();
    // E-P05: the disabled button's label is the reason.
    expect(screen.getByText("Falta el comprobante")).toBeOnTheScreen();
    expect(screen.queryByText(/Queda pendiente hasta/)).toBeNull();
    // D4 (E-P05): the QR sale is tagged «Por confirmar» in the hero.
    expect(
      within(screen.getByTestId("payment-charge-block")).getByText("Por confirmar"),
    ).toBeOnTheScreen();
  });

  it("sends the photographed receipt from the one «por QR» button", async () => {
    const sent = jest.fn();
    const screen = await openRegisterPayment({
      "POST /api/v1/assistant/clients/client-lucia/transfer-payments": (init) => {
        sent(JSON.parse(String(init?.body)));
        return jsonResponse({ id: "payment-1", state: "pending" }, 201);
      },
    });

    await fireEvent.press(screen.getByRole("radio", { name: /^QR/ }));
    await fireEvent.press(screen.getByRole("button", { name: "Fotografiar comprobante" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Confirmar Bs 697 por QR" })).toBeEnabled(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 697 por QR" }));

    await waitFor(() => expect(screen.getByText("Comprobante enviado")).toBeOnTheScreen());
    expect(sent).toHaveBeenCalledWith(
      expect.objectContaining({ planId: "plan-12", imageAssetId: "asset-1" }),
    );
  });

  it("asks for the invoice with a «Pide factura» switch that shows the NIT and the name", async () => {
    const paid = jest.fn();
    const screen = await openRegisterPayment({
      "/api/v1/assistant/clients/client-lucia/invoice-data": () =>
        jsonResponse({ invoiceData: null }),
      "POST /api/v1/assistant/clients/client-lucia/cash-payments": (init) => {
        paid(JSON.parse(String(init?.body)));
        return jsonResponse({ code: "service_unavailable" }, 503);
      },
    });

    const toggle = screen.getByRole("switch", { name: "Pide factura" });
    expect(toggle).toHaveProp("accessibilityState", { checked: false });
    expect(screen.queryByLabelText("NIT o CI")).toBeNull();

    await fireEvent.press(toggle);
    expect(screen.getByRole("switch", { name: "Pide factura" })).toHaveProp("accessibilityState", {
      checked: true,
    });
    // 15A: how she pays goes first; what was asked for is kept.
    expect(screen.getByText("Elige cómo paga")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("radio", { name: "Efectivo" }));
    expect(screen.getByRole("button", { name: "Confirmar Bs 697 en efectivo" })).toBeDisabled();
    expect(screen.getByText("Completa el NIT o CI")).toBeOnTheScreen();
    // E-P02: the switch has no line under it.
    expect(screen.queryByText("Sin factura si no la pide")).toBeNull();

    await fireEvent.changeText(screen.getByLabelText("NIT o CI"), "1020304050");
    await fireEvent.changeText(screen.getByLabelText("Nombre o razón social"), "Estudio Ana SRL");
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 697 en efectivo" }));

    await waitFor(() =>
      expect(paid).toHaveBeenCalledWith(
        expect.objectContaining({
          invoiceData: { taxId: "1020304050", name: "Estudio Ana SRL" },
        }),
      ),
    );
    // Owner, 2026-11-28 (item 6): QR asks for the invoice too, with the same data.
    await fireEvent.press(screen.getByRole("radio", { name: /^QR/ }));
    expect(screen.getByRole("switch", { name: "Pide factura" })).toHaveProp("accessibilityState", {
      checked: true,
    });
  });

  it("titles the days «Empieza» and notes the current Plan's end on a renewal", async () => {
    const screen = await openRegisterPayment({
      "/api/v1/assistant/clients/client-lucia": () =>
        jsonResponse({
          ...overview,
          subscription: { status: "active", subscription, renewalStartsOn: "2026-10-13" },
        }),
      "/api/v1/studio-rules": () =>
        jsonResponse({ cancellationWindowHours: 2.5, openingDate: null, startDateLimitDays: 14 }),
    });

    // E-P02, E-P04: small capitals on the closed card.
    expect(screen.getByText("Empieza")).toHaveStyle({ textTransform: "uppercase" });
    expect(screen.getByText("el actual vence el lun 12 oct")).toBeOnTheScreen();
    // E-P04: plain text at the card's edge, no capsule.
    expect(screen.getByTestId("start-date-aside")).toHaveStyle({
      backgroundColor: "transparent",
      paddingHorizontal: 0,
    });
    expect(screen.getByTestId("start-date-2026-10-13")).toHaveProp("accessibilityState", {
      selected: true,
    });
  });

  // Rosa Emma: the old Crema #F9F4F2 is no card colour any more.
  it("paints no Crema card anywhere on the screen", async () => {
    const screen = await openRegisterPayment();

    expect(backgrounds(screen.toJSON() as Node)).not.toContain("#F9F4F2");
    await fireEvent.press(screen.getByRole("radio", { name: /^QR/ }));
    expect(backgrounds(screen.toJSON() as Node)).not.toContain("#F9F4F2");
  });
});

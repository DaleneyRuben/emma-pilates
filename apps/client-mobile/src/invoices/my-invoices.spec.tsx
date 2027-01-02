import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

import { openProfile, openProfileOnTablet, readRoutes } from "../profile/profile-test-support";
import { clientNotificationDestination } from "../notifications/notification-destinations";
import {
  ancestorBackgrounds,
  createClientRuntime,
  jsonResponse,
  routeFetcher,
} from "../test-support";

const mockDownloadInvoice = jest.fn();
jest.mock("./invoice-download", () => ({
  downloadInvoice: (...args: unknown[]) => mockDownloadInvoice(...args),
}));

jest.setTimeout(20_000);

const ready = {
  paymentId: "payment-1",
  purchaseLabel: "Paquete de 8 clases",
  amountDueCentavos: 50_200,
  paidAt: "2026-11-05T13:30:00.000Z",
  state: "ready",
  voided: false,
  invoiceData: { taxId: "123456", name: "Mariana Quiroga" },
  file: {
    fileName: "factura-000123.pdf",
    mediaType: "application/pdf",
    byteSize: 248_000,
    uploadedAt: "2026-11-05T14:42:00.000Z",
  },
};
const preparing = {
  ...ready,
  paymentId: "payment-2",
  purchaseLabel: "Evaluación nutricional",
  amountDueCentavos: 12_000,
  paidAt: "2026-11-03T13:30:00.000Z",
  state: "preparing",
  file: null,
};
const voided = {
  ...ready,
  paymentId: "payment-3",
  paidAt: "2026-10-06T13:30:00.000Z",
  voided: true,
};

// FIX-051: the API draws each PDF page as a PNG (a header is enough here).
const pngPage = () => {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(bytes.buffer).setUint32(16, 1400);
  new DataView(bytes.buffer).setUint32(20, 1980);
  return new Response(bytes, { headers: { "Content-Type": "image/png", "X-Page-Count": "2" } });
};

const openInvoices = async (items: unknown[], tablet = false) => {
  const screen = await (tablet ? openProfileOnTablet : openProfile)(
    createClientRuntime(
      routeFetcher({
        ...readRoutes,
        "/api/v1/clients/current/invoices": () => jsonResponse({ items }),
        "/api/v1/clients/current/invoices/payment-1/file/pages/1": pngPage,
        "/api/v1/clients/current/invoices/payment-1/file/pages/2": pngPage,
        "/api/v1/clients/current/invoices/payment-1/file": pngPage,
      }),
    ),
  );
  // Follow-up 293: Perfil's «Tu plan» names the row «Facturas».
  await fireEvent.press(screen.getByRole("button", { name: "Facturas" }));
  return screen;
};

// FIX-044 (follow-up 248, K1–K3): the Client's invoices in Perfil.
describe("Mis facturas", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    mockDownloadInvoice.mockReset();
    jest.restoreAllMocks();
  });

  it("says she has none yet", async () => {
    const screen = await openInvoices([]);

    expect(await screen.findByText("Aún no tienes facturas")).toBeOnTheScreen();
    // Boards C17b, 17Tb (audit row 20): the side drawing in place of a disc.
    expect(
      screen.getByTestId("empty-state-illustration", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("empty-state-disc", { includeHiddenElements: true })).toBeNull();
    // §3.6: an empty state is its drawing and one sentence, no second line.
    expect(
      screen.queryByText("Cuando pidas factura al pagar, el estudio la sube aquí y te avisamos."),
    ).toBeNull();
  });

  it("lists ready, in-preparation and voided invoices", async () => {
    const screen = await openInvoices([ready, preparing, voided]);
    await screen.findAllByTestId("invoice-row-glyph", { includeHiddenElements: true });
    // Audit CH-23 (C17 fila): each row's glyph sits on a 40 pt 100 disc, the
    // row gap 10, padding 10/12, at least 48 pt.
    expect(
      screen.getAllByTestId("invoice-row-disc", { includeHiddenElements: true })[0],
    ).toHaveStyle({ backgroundColor: "#EFE1DD", borderRadius: 20, height: 40, width: 40 });
    expect(
      await screen.findByRole("button", { name: /Paquete de 8 clases, jue 5 nov/ }),
    ).toHaveStyle({ gap: 10, minHeight: 48, paddingVertical: 12 });

    expect(
      await screen.findByRole("button", { name: /Paquete de 8 clases, jue 5 nov, Bs 502, Lista/ }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", {
        name: /Evaluación nutricional, mar 3 nov, Bs 120, En preparación/,
      }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: /Paquete de 8 clases, mar 6 oct, Bs 502, Pago anulado/ }),
    ).toBeOnTheScreen();
    // FIX-089: «Lista» and «En preparación» are words; a voided sale is the
    // exception, on the one Rubor pill.
    expect(ancestorBackgrounds(screen.getByText("Lista"))).not.toContain("#E7CCBF");
    expect(ancestorBackgrounds(screen.getByText("En preparación"))).not.toContain("#E7CCBF");
    // Follow-up 285: both states in `pastilla`, the same weight either way.
    expect(screen.getByText("En preparación")).toHaveStyle({ fontFamily: "FiraSans_600SemiBold" });
    expect(screen.getByText("Lista")).toHaveStyle({ fontFamily: "FiraSans_600SemiBold" });
    // Redesign C17: every state is a label; the voided one is outlined in Destructivo.
    expect(screen.getByText("Pago anulado")).toHaveStyle({ color: "#A04640" });
    expect(
      screen.getByText(
        "Las facturas salen a nombre del NIT o CI que diste al pagar. Si un dato está mal, avísale al estudio.",
      ),
    ).toBeOnTheScreen();
  });

  it("opens an invoice and downloads it", async () => {
    mockDownloadInvoice.mockResolvedValue("shared");
    const screen = await openInvoices([ready]);

    await fireEvent.press(
      await screen.findByRole("button", { name: /Paquete de 8 clases, jue 5 nov/ }),
    );
    expect(await screen.findByText("Mariana Quiroga")).toBeOnTheScreen();
    expect(screen.getByText("123456")).toBeOnTheScreen();
    // Audit CH-07 (C17c datos): 14 pt rows, padding 12/14, hairlines inset by 14.
    expect(screen.getByText("NIT o CI")).toHaveStyle({
      fontFamily: "FiraSans_400Regular",
      fontSize: 14,
    });
    expect(screen.getByText("123456")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 14,
    });
    expect(screen.getAllByTestId("invoice-fact")[0]).toHaveStyle({
      paddingVertical: 12,
    });
    expect(screen.getAllByTestId("invoice-fact")[1]).not.toHaveStyle({ borderTopWidth: 1 });
    expect(screen.queryByTestId("invoice-fact-divider")).toBeNull();
    // Audit CH-06 (C17c): the back control names Mis facturas.
    expect(screen.getByRole("button", { name: "Volver a Mis facturas" })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Descargar" }));

    await waitFor(() => expect(mockDownloadInvoice).toHaveBeenCalledTimes(1));
    expect(mockDownloadInvoice.mock.calls[0][0]).toMatchObject({
      paymentId: "payment-1",
      fileName: "factura-000123.pdf",
      mediaType: "application/pdf",
    });
  });

  // Verification n.º 45 (follow-up 256 § 3): a PDF shows its first page and
  // opens every page in the viewer, which downloads too.
  it("shows a PDF's first page and opens the whole invoice", async () => {
    mockDownloadInvoice.mockResolvedValue("shared");
    const screen = await openInvoices([ready]);

    await fireEvent.press(
      await screen.findByRole("button", { name: /Paquete de 8 clases, jue 5 nov/ }),
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Ver la factura, 2 páginas" }));

    expect(await screen.findByText("Factura · 1 de 2")).toBeOnTheScreen();
    expect(await screen.findByLabelText("Página 2 de 2")).toBeOnTheScreen();
    // C17v (follow-up 341a): the viewer's «Descargar» is the standard
    // primary button on its light ground.
    const viewer = within(screen.getByTestId("pdf-invoice-viewer"));
    expect(viewer.getByRole("button", { name: "Descargar" })).toHaveStyle({
      backgroundColor: "#93615D",
      borderColor: "#93615D",
    });
    const downloads = screen.getAllByRole("button", { name: "Descargar" });
    await fireEvent.press(downloads[downloads.length - 1]);

    await waitFor(() => expect(mockDownloadInvoice).toHaveBeenCalledTimes(1));
  });

  // C17c4: a photo invoice is a 150 × 200 preview with a 10 pt radius.
  it("draws a photo invoice's preview at 150 × 200", async () => {
    const photo = {
      ...ready,
      file: { ...ready.file, fileName: "factura.png", mediaType: "image/png" },
    };
    const screen = await openInvoices([photo]);

    await fireEvent.press(
      await screen.findByRole("button", { name: /Paquete de 8 clases, jue 5 nov/ }),
    );

    // Follow-up 325: the box has that size from the first frame, with the
    // skeleton in it until the photo is drawn.
    expect(await screen.findByTestId("invoice-photo")).toHaveStyle({
      borderRadius: 10,
      height: 200,
      width: 150,
    });
    expect(screen.getByTestId("invoice-photo-skeleton")).toBeOnTheScreen();
    expect(await screen.findByLabelText("Vista previa de la factura")).toBeOnTheScreen();
  });

  // FIX-049: on Android the PDF goes straight to Descargas (K3 «Guardada en
  // Descargas»); the folder picker's fallback keeps «Factura guardada».
  it.each([
    ["downloads", "Guardada en Descargas"],
    ["saved", "Factura guardada"],
  ])("tells her where a %s invoice went", async (outcome, title) => {
    mockDownloadInvoice.mockResolvedValue(outcome);
    const screen = await openInvoices([ready]);

    await fireEvent.press(
      await screen.findByRole("button", { name: /Paquete de 8 clases, jue 5 nov/ }),
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Descargar" }));

    expect(await screen.findByText(title)).toBeOnTheScreen();
  });

  it("says so when the download fails", async () => {
    mockDownloadInvoice.mockRejectedValue(new Error("offline"));
    const screen = await openInvoices([ready]);

    await fireEvent.press(
      await screen.findByRole("button", { name: /Paquete de 8 clases, jue 5 nov/ }),
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Descargar" }));

    expect(
      await screen.findByText("No pudimos descargar la factura. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    // Round 2 (C17j): a failure is red.
    expect(screen.getByText("No pudimos descargar la factura. Inténtalo de nuevo.")).toHaveStyle({
      color: "#A04640",
    });
    // Audit CH-08 (C17c, C17j): the notice and «Descargar» follow the data
    // card in the content, with no white panel of their own.
    const actions = screen.getByTestId("invoice-actions");
    expect(actions).toHaveStyle({ gap: 8, marginTop: 2 });
    expect(actions).not.toHaveStyle({ backgroundColor: "#FFFDFA" });
    expect(screen.queryByTestId("invoice-footer")).toBeNull();
    expect(actions.parent).toBe(screen.getByTestId("invoice-details").parent);
  });

  it("tells her when an invoice is still being prepared", async () => {
    const screen = await openInvoices([preparing]);

    await fireEvent.press(
      await screen.findByRole("button", { name: /Evaluación nutricional, mar 3 nov/ }),
    );

    expect(await screen.findByText("El estudio está preparando tu factura")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Descargar" })).toBeNull();
  });

  it("opens Mis facturas from the «Tu factura está lista» notification", () => {
    expect(clientNotificationDestination("invoice")).toEqual([
      "ProfileTab",
      { screen: "MyInvoices" },
    ]);
  });

  // Follow-up 289 (17T, S04): the list in the 392 pt panel, the chosen invoice
  // beside it with «Descargar» under its data.
  // The notice of a panel stands on the whole screen, right over the tab bar.
  it("says over the tab bar where a tablet saved the invoice", async () => {
    mockDownloadInvoice.mockResolvedValue("downloads");
    const screen = await openInvoices([ready], true);
    await fireEvent.press(
      await screen.findByRole("button", { name: /Paquete de 8 clases, jue 5 nov/ }),
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Descargar" }));

    const layer = within(await screen.findByTestId("notice-layer"));
    expect(layer.getByTestId("invoice-toast")).toHaveStyle({
      bottom: 22 + 68 + 16,
      left: 16,
      right: 16,
    });
  });

  it("opens an invoice beside the list on a tablet", async () => {
    mockDownloadInvoice.mockResolvedValue("shared");
    const screen = await openInvoices([ready, preparing], true);

    const list = await screen.findByTestId("split-panels-list");
    expect(list).toHaveStyle({ width: 392 });
    // R01: the list starts where the title does.
    expect(
      StyleSheet.flatten(screen.getByTestId("invoices-list").props.contentContainerStyle),
    ).toMatchObject({ paddingLeft: 32 });
    const detail = screen.getByTestId("split-panels-detail");
    expect(within(detail).getByText("Elige una factura")).toBeOnTheScreen();
    // Board 17Tn: the document glyph on a rosa 50 disc, a Work Sans 16/600 title.
    expect(
      within(detail).getByTestId("empty-state-icon-document", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(
      within(detail).getByTestId("empty-state-disc", { includeHiddenElements: true }),
    ).toHaveStyle({ backgroundColor: "#FAF7F2", borderColor: "#DABDB8" });
    expect(within(detail).getByText("Elige una factura")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 16,
    });

    const row = within(list).getByRole("button", { name: /Paquete de 8 clases, jue 5 nov/ });
    await fireEvent.press(row);

    expect(await within(detail).findByText("Mariana Quiroga")).toBeOnTheScreen();
    expect(within(detail).getByRole("header", { name: "Factura" })).toBeOnTheScreen();
    expect(within(detail).queryByTestId("back-bar")).toBeNull();
    expect(row).toBeSelected();
    // Audit CH-11 (17T): the chosen row is filled 600 with white words, disc and label.
    expect(row).toHaveStyle({ backgroundColor: "#93615D", borderRadius: 16 });
    expect(within(row).getByText("Paquete de 8 clases")).toHaveStyle({ color: "#FFFDFA" });
    expect(within(row).getByText(/^jue 5 nov · /)).toHaveStyle({ color: "#FFFDFA" });
    expect(within(row).getByTestId("invoice-row-disc")).toHaveStyle({ backgroundColor: "#FFFDFA" });
    expect(within(row).getByTestId("exception-pill")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#FFFDFA",
    });
    expect(screen.getByRole("header", { name: "Mis facturas" })).toBeOnTheScreen();
    // Audit CH-08 (17T): «Descargar» follows the data card, no footer panel.
    expect(within(detail).queryByTestId("invoice-footer")).toBeNull();
    expect(within(detail).getByTestId("invoice-actions")).not.toHaveStyle({
      backgroundColor: "#FFFDFA",
    });
    await fireEvent.press(within(detail).getByRole("button", { name: "Descargar" }));
    await waitFor(() => expect(mockDownloadInvoice).toHaveBeenCalledTimes(1));

    await fireEvent.press(
      within(list).getByRole("button", { name: /Evaluación nutricional, mar 3 nov/ }),
    );
    expect(
      await within(detail).findByText("El estudio está preparando tu factura"),
    ).toBeOnTheScreen();
  });
});

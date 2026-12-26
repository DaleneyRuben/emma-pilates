import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StyleSheet, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { loadPdfPage } from "./load-pdf-page";
import { Text as ScaleText } from "../ui/text";
import { colors } from "../ui/tokens";
import { PdfInvoice } from "./pdf-invoice";

// FIX-051 (verification n.º 45, design follow-up 256 § 3, ADR-0110): a PDF
// invoice shows its first page like a photo and opens every page in a
// full-screen viewer; the API draws each page as a PNG.

/** A PNG header for a page 1400 × 1980 (only the IHDR size is read). */
const pngPage = () => {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(bytes.buffer).setUint32(16, 1400);
  new DataView(bytes.buffer).setUint32(20, 1980);
  return bytes;
};

const pageFetcher = (pageCount: number) =>
  jest.fn((input: RequestInfo | URL) =>
    Promise.resolve(
      String(input).endsWith(`/pages/${pageCount + 1}`)
        ? new Response(null, { status: 404 })
        : new Response(pngPage(), {
            headers: { "Content-Type": "image/png", "X-Page-Count": String(pageCount) },
          }),
    ),
  ) as unknown as typeof globalThis.fetch;

// The viewer's own provider starts from its parent's metrics, as in the app.
const metrics = {
  frame: { height: 874, width: 402, x: 0, y: 0 },
  insets: { bottom: 34, left: 0, right: 0, top: 62 },
};

const failing = jest.fn(() =>
  Promise.resolve(new Response(null, { status: 500 })),
) as unknown as typeof globalThis.fetch;

// Follow-up 341a: the viewer's ground is light, so its footer is too.
const footer = <ScaleText variant="cuerpo">Descargar</ScaleText>;

const renderInvoice = (
  fetcher: typeof globalThis.fetch,
  compact = false,
  extra: Partial<Parameters<typeof PdfInvoice>[0]> = {},
) =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}>
        <PdfInvoice
          cacheKey={["invoice", "payment-1"]}
          compact={compact}
          fetcher={fetcher}
          fileName="Factura 204.pdf"
          footer={<Text>Descargar</Text>}
          pageUrl={(page) => `/invoices/payment-1/file/pages/${page}`}
          {...extra}
        />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );

describe("loadPdfPage", () => {
  it("reads the page image, its proportions and the page count", async () => {
    const page = await loadPdfPage(pageFetcher(2), "/pages/1");

    expect(page.pageCount).toBe(2);
    expect(page.aspectRatio).toBeCloseTo(1400 / 1980);
    expect(page.uri.startsWith("data:image/png;base64,")).toBe(true);
  });

  // Review of FIX-051: the API draws at most 100 pages.
  it("counts at most the 100 pages the API draws", async () => {
    const page = await loadPdfPage(pageFetcher(300), "/pages/1");

    expect(page.pageCount).toBe(100);
  });

  it("throws when the page cannot be drawn, so the query retries", async () => {
    await expect(loadPdfPage(pageFetcher(1), "/pages/2")).rejects.toThrow();
  });
});

describe("PdfInvoice", () => {
  it("shows the first page with how many pages there are", async () => {
    const screen = await renderInvoice(pageFetcher(2));

    expect(
      await screen.findByRole("button", { name: "Ver la factura, 2 páginas" }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Ver · 2 páginas")).toBeOnTheScreen();
    expect(screen.getByLabelText("Primera página de la factura")).toBeOnTheScreen();
  });

  it("says «1 página» for a one-page invoice", async () => {
    const screen = await renderInvoice(pageFetcher(1));

    expect(await screen.findByText("Ver · 1 página")).toBeOnTheScreen();
  });

  it("opens every page in the viewer, with the footer, and closes it", async () => {
    const fetcher = pageFetcher(2);
    const screen = await renderInvoice(fetcher);

    await fireEvent.press(await screen.findByRole("button", { name: "Ver la factura, 2 páginas" }));

    expect(await screen.findByText("Factura · 1 de 2")).toBeOnTheScreen();
    await waitFor(() => {
      expect(screen.getByLabelText("Página 2 de 2")).toBeOnTheScreen();
    });
    expect(screen.getByLabelText("Página 1 de 2")).toBeOnTheScreen();
    expect(screen.getAllByText("Descargar")).toHaveLength(1);

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));

    await waitFor(() => {
      expect(screen.queryByText("Factura · 1 de 2")).toBeNull();
    });
  });

  // Audit 2-141: a later page that fails says so and loads again on request.
  it("offers «Reintentar» in the place of a page that failed", async () => {
    let broken = true;
    const pages = pageFetcher(2);
    const fetcher = jest.fn((input: RequestInfo | URL) =>
      broken && String(input).endsWith("/pages/2")
        ? Promise.resolve(new Response(null, { status: 500 }))
        : pages(input),
    ) as unknown as typeof globalThis.fetch;
    const screen = await renderInvoice(fetcher, false, { footer });
    await fireEvent.press(await screen.findByRole("button", { name: "Ver la factura, 2 páginas" }));

    const retry = await screen.findByRole("button", { name: "Reintentar" }, { timeout: 4000 });
    expect(screen.getByText("No pudimos mostrar la factura.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Página 1 de 2")).toBeOnTheScreen();

    broken = false;
    await fireEvent.press(retry);
    expect(await screen.findByLabelText("Página 2 de 2")).toBeOnTheScreen();
  });

  // Review of FIX-051: when the first page cannot be drawn, the file's name
  // shows instead of a spinner that never ends.
  it("falls back to the file's name when the first page fails", async () => {
    const screen = await renderInvoice(failing);

    expect(await screen.findByText("Factura 204.pdf", {}, { timeout: 5000 })).toBeOnTheScreen();
    expect(screen.getByLabelText("Factura en PDF")).toBeOnTheScreen();
  });

  // C17c, C17c5, C17c6: a small page, 140 pt wide with a rosa 200 rule, and
  // «Ver · N páginas» on an 8 pt-radius etiqueta.
  it("draws the preview as a 140 pt page with an etiqueta-shaped pill", async () => {
    const screen = await renderInvoice(pageFetcher(2));

    const page = await screen.findByRole("button", { name: "Ver la factura, 2 páginas" });
    expect(page).toHaveStyle({ borderColor: "#DABDB8", borderRadius: 8, width: 140 });
    expect(screen.getByTestId("pdf-invoice-pill")).toHaveStyle({
      borderRadius: 8,
      height: 24,
      paddingHorizontal: 8,
    });
  });

  it("draws the no-preview tile at the same 140 pt in white", async () => {
    const screen = await renderInvoice(failing);

    const tile = await screen.findByLabelText("Factura en PDF", {}, { timeout: 5000 });
    expect(tile).toHaveStyle({
      backgroundColor: colors.card,
      borderColor: "#DABDB8",
      width: 140,
    });
  });

  // E-D27: the Staff app's small thumbnail is 64 × 90 with its hairline.
  it("keeps the compact thumbnail at 64 pt with its hairline", async () => {
    const screen = await renderInvoice(pageFetcher(1), true);

    const page = await screen.findByRole("button", { name: "Ver la factura, 1 página" });
    expect(page).toHaveStyle({ borderColor: "#DABDB8", width: 64 });
  });

  // E-D29: the Staff viewer names the file, «factura-131.pdf · 1 de 2».
  it("titles the viewer with the given name", async () => {
    const screen = await renderInvoice(pageFetcher(2), true, { footer, title: "factura-131.pdf" });

    await fireEvent.press(await screen.findByRole("button", { name: "Ver la factura, 2 páginas" }));

    expect(await screen.findByText("factura-131.pdf · 1 de 2")).toBeOnTheScreen();
  });

  // E-D27: «Ver · N páginas» beside the thumbnail opens the same viewer.
  it("opens the viewer when the caller asks for it", async () => {
    const onOpenChange = jest.fn();
    const screen = await renderInvoice(pageFetcher(2), true, { footer, onOpenChange, open: true });

    expect(await screen.findByText("Factura · 1 de 2")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  // E-D29a: the pages could not be drawn; the tile opens a viewer that says so.
  it("opens a viewer without pages that says why", async () => {
    const screen = await renderInvoice(failing, true, {
      footer,
      failedNote: "No pudimos mostrar las páginas. Puedes subirla igual.",
      title: "factura-131.pdf",
    });

    await fireEvent.press(
      await screen.findByRole("button", { name: "Ver la factura" }, { timeout: 5000 }),
    );

    expect(await screen.findByText("factura-131.pdf")).toBeOnTheScreen();
    expect(
      screen.getByText("No pudimos mostrar las páginas. Puedes subirla igual."),
    ).toBeOnTheScreen();
    expect(screen.getAllByText("Descargar")).toHaveLength(1);
    // Independent review: the note stays in the column, not across the full
    // width the pages area now spans.
    expect(
      StyleSheet.flatten(screen.getByTestId("pdf-invoice-pageless").props.style),
    ).toMatchObject({ marginHorizontal: 16 });
  });
});

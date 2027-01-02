import { MobileQueryProvider, WideScreens } from "@pilates/mobile-core";
import { render, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { ClientFetcherContext } from "../client-fetcher";
import { jsonResponse, routeFetcher } from "../test-support";
import { InvoiceDetailScreen } from "./invoice-detail-screen";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual<object>("@react-navigation/native"),
  useNavigation: () => ({ goBack: jest.fn() }),
}));
jest.mock("../ui/back-label", () => ({ useBackLabel: () => "Mis facturas" }));

const photo = {
  paymentId: "payment-1",
  purchaseLabel: "Paquete de 8 clases",
  amountDueCentavos: 47_600,
  paidAt: "2026-11-05T13:30:00.000Z",
  state: "ready",
  voided: false,
  invoiceData: { taxId: "4567890", name: "Lucía Fernández" },
  file: {
    fileName: "factura.jpg",
    mediaType: "image/jpeg",
    byteSize: 1_000,
    uploadedAt: "2026-11-05T14:42:00.000Z",
  },
};

// UI audit, CLI-001 (C17c9): opened alone on a tablet, the rows and «Descargar»
// ran from one edge of the screen to the other.
describe("one invoice alone on a tablet", () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    [1194, 834],
    [834, 1194],
  ])("keeps the title, the rows and the button in one column (%i × %i)", async (width, height) => {
    jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height, scale: 2, width });
    const screen = await render(
      <MobileQueryProvider>
        <ClientFetcherContext.Provider
          value={routeFetcher({
            "/api/v1/clients/current/invoices": () => jsonResponse({ items: [photo] }),
          })}
        >
          <WideScreens>
            <InvoiceDetailScreen route={{ params: { paymentId: "payment-1" } }} />
          </WideScreens>
        </ClientFetcherContext.Provider>
      </MobileQueryProvider>,
    );

    await screen.findByText("Lucía Fernández");
    expect(screen.getByTestId("screen-top-bar-content")).toHaveStyle({ maxWidth: 520 });
    const column = screen.getByTestId("tablet-column");
    expect(column).toHaveStyle({ alignSelf: "center", maxWidth: 520 });
    expect(within(column).getByTestId("invoice-details")).toBeOnTheScreen();
    expect(within(column).getByRole("button", { name: "Descargar" })).toBeOnTheScreen();
  });
});

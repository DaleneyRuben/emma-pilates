import { render } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { InvoiceFileCard } from "./invoice-cards";

jest.mock("../staff-fetcher", () => ({ useStaffFetcher: () => jest.fn() }));

describe("an uploaded invoice's card", () => {
  // E-D21a: the hour never stands alone on its line.
  it("keeps the day and the hour it was uploaded together", async () => {
    const screen = await render(
      <QueryClientProvider client={new QueryClient()}>
        <InvoiceFileCard
          file={{
            byteSize: 248_000,
            fileName: "factura.jpg",
            mediaType: "image/jpeg",
            uploadedAt: "2026-11-05T23:40:00.000Z",
            uploadedByName: "Ana Gutiérrez",
          }}
          paymentId="payment-9"
        />
      </QueryClientProvider>,
    );

    expect(
      screen.getByText(/^Subida por Ana Gutiérrez · jue\u00a05\u00a0nov\u00a0·\u00a019:40$/, {
        normalizer: (text) => text,
      }),
    ).toBeOnTheScreen();
  });
});

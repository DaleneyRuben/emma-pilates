import { cleanup, fireEvent, render, within } from "@testing-library/react-native";

import { PaymentInvoiceStep } from "./payment-invoice-step";

const sofia = {
  amountDueCentavos: 186_200,
  clientName: "Sofía Guzmán",
  invoiceData: { name: "Sofía Guzmán", taxId: "4512367" },
  kind: "plan" as const,
  method: "transfer" as const,
  nextPlan: true,
  planName: "Trimestral 36 clases",
};

// E-D40 / E-D40T: confirmed, and she asked for an invoice: upload it now or later.
describe("Pago confirmado · pidió factura (E-D40)", () => {
  afterEach(async () => {
    await cleanup();
  });

  it("says she asked for an invoice and lists the sale", async () => {
    const screen = await render(
      <PaymentInvoiceStep onLater={jest.fn()} onUpload={jest.fn()} payment={sofia} />,
    );

    const result = screen.getByTestId("payment-invoice-result");
    expect(within(result).getByText("Pago confirmado")).toBeOnTheScreen();
    expect(within(result).getByText("Sofía pidió factura.")).toBeOnTheScreen();
    const data = screen.getByTestId("payment-invoice-data");
    // 344u: the result's last line is the first of the sale's rows.
    expect(data).toHaveStyle({ borderTopWidth: 0 });
    expect(within(data).getByText("Plan siguiente")).toBeOnTheScreen();
    expect(within(data).getByText("Trimestral 36 clases")).toBeOnTheScreen();
    expect(within(data).getByText("Transferencia")).toBeOnTheScreen();
    expect(within(data).getByText("Bs 1.862")).toBeOnTheScreen();
    expect(within(data).getByText("Factura")).toBeOnTheScreen();
    expect(within(data).getByText("NIT 4512367 · Sofía Guzmán")).toBeOnTheScreen();
  });

  it("names a Plan that is not the next one «Plan»", async () => {
    const screen = await render(
      <PaymentInvoiceStep
        onLater={jest.fn()}
        onUpload={jest.fn()}
        payment={{ ...sofia, nextPlan: false }}
      />,
    );

    expect(within(screen.getByTestId("payment-invoice-data")).getByText("Plan")).toBeOnTheScreen();
  });

  it("uploads now or leaves it for later", async () => {
    const onUpload = jest.fn();
    const onLater = jest.fn();
    const screen = await render(
      <PaymentInvoiceStep onLater={onLater} onUpload={onUpload} payment={sofia} />,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Subir factura ahora" }));
    expect(onUpload).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: "Después" }));
    expect(onLater).toHaveBeenCalledTimes(1);
  });
});

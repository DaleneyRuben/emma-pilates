import { fireEvent, render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { FrontDeskReceiptCard } from "./front-desk-receipt-card";

// Walkthrough 21: the receipt waits on S10 until «Enviar comprobante».
// Walkthrough 2 n.º 38 (design follow-up 254 § 2): it can come from the
// camera or from the gallery, for one the Client sent by WhatsApp.
describe("front-desk receipt", () => {
  it("offers the camera and the gallery until a receipt is chosen", async () => {
    const onChoose = jest.fn();
    const screen = await render(<FrontDeskReceiptCard onChoose={onChoose} receipt={null} />);

    expect(screen.getByText("Comprobante")).toBeOnTheScreen();
    // E-P05: the two buttons say it; no line under «Comprobante».
    expect(
      screen.queryByText("Fotografíalo o elígelo de la galería si llegó por WhatsApp"),
    ).toBeNull();
    // FIX-089: the sources are secondary buttons, Crema with an ink outline (audit 2-81).
    for (const name of ["Fotografiar comprobante", "Elegir de la galería"]) {
      expect(screen.getByRole("button", { name })).toHaveStyle({
        backgroundColor: "#FFFDFA",
        borderColor: "#4A4A4A",
        borderWidth: 1.5,
      });
    }
    // Audit 2-81 (E-P05): one under the other on a phone.
    expect(screen.getByTestId("front-desk-sources")).toHaveStyle({ flexDirection: "column" });
    await fireEvent.press(screen.getByRole("button", { name: "Fotografiar comprobante" }));
    await fireEvent.press(screen.getByRole("button", { name: "Elegir de la galería" }));
    expect(onChoose.mock.calls).toEqual([["camera"], ["library"]]);
  });

  it("sets them side by side on a tablet (E-P09aT)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await render(<FrontDeskReceiptCard onChoose={jest.fn()} receipt={null} />);

    expect(screen.getByTestId("front-desk-sources")).toHaveStyle({ flexDirection: "row" });
    jest.restoreAllMocks();
  });

  it("says the receipt is ready and lets her change it", async () => {
    const onChoose = jest.fn();
    const screen = await render(
      <FrontDeskReceiptCard onChoose={onChoose} receipt={{ imageAssetId: "asset-1" }} />,
    );

    expect(screen.getByText("Comprobante listo")).toBeOnTheScreen();
    // E-P05e: «Comprobante listo» alone; the button below says it is not sent.
    expect(screen.queryByText("Todavía no se envió")).toBeNull();
    expect(screen.queryByRole("button", { name: "Elegir de la galería" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Cambiar" }));
    await fireEvent.press(screen.getByRole("button", { name: "Elegir de la galería" }));
    expect(onChoose).toHaveBeenCalledWith("library");
  });
});

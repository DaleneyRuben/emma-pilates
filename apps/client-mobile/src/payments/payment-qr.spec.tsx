import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse, routeFetcher } from "../test-support";
import { baseRoutes, intent, openPlanDetail, pngHeader } from "./purchase-test-support";

jest.setTimeout(30_000);

async function openPayment() {
  const screen = await openPlanDetail(
    routeFetcher({
      ...baseRoutes(0),
      // A bank QR exported wider than tall.
      "/api/v1/transfer-instructions/qr": () =>
        new Response(pngHeader(400, 200), { headers: { "Content-Type": "image/png" } }),
      "POST /api/v1/purchase-intents": () => jsonResponse(intent, 201),
    }),
  );
  await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));
  await waitFor(() => {
    expect(screen.getByLabelText("Código QR del estudio")).toBeOnTheScreen();
  });
  return screen;
}

// MOB-062, design follow-up 95: the studio QR on 10.
describe("Client payment QR", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("draws the QR whole at its own proportions", async () => {
    const screen = await openPayment();

    await waitFor(() => {
      expect(screen.getByLabelText("Código QR del estudio")).toHaveStyle({
        height: 73,
        width: 146,
      });
    });
    expect(screen.getByLabelText("Código QR del estudio")).toHaveProp("resizeMode", "contain");
  });

  it("opens the QR full screen from the QR and from Ampliar", async () => {
    const screen = await openPayment();

    await fireEvent.press(
      screen.getByRole("button", { name: "Código QR del estudio. Toca para ampliarlo." }),
    );
    expect(screen.getByLabelText("Código QR ampliado")).toBeOnTheScreen();
    const view = within(screen.getByTestId("full-screen-image"));
    expect(view.getByText("QR del estudio")).toBeOnTheScreen();
    // Follow-up 361: to pay from another phone, it says how much too.
    expect(view.getByText("Monto exacto")).toBeOnTheScreen();
    expect(view.getByText("Bs 560")).toBeOnTheScreen();
    // C10a: the QR in a white card on the rosa 50 ground.
    expect(screen.getByTestId("full-screen-image-page")).toHaveStyle({
      backgroundColor: "#FAF7F2",
    });
    expect(screen.getByTestId("full-screen-image-card")).toBeOnTheScreen();
    // Round 2 (C10a): no note under the enlarged QR.
    expect(screen.queryByText(/Guárdalo para elegirlo/)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByLabelText("Código QR ampliado")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Ampliar" }));
    expect(screen.getByLabelText("Código QR ampliado")).toBeOnTheScreen();
  });

  it("closes the full-screen QR with the back gesture", async () => {
    const screen = await openPayment();
    await fireEvent.press(screen.getByRole("button", { name: "Ampliar" }));

    await fireEvent(screen.getByTestId("full-screen-image"), "requestClose");

    expect(screen.queryByLabelText("Código QR ampliado")).toBeNull();
  });
});

import { act, cleanup, fireEvent } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, expiredOverview, openLucia } from "./assistant-fixtures";

jest.setTimeout(20_000);

type Route = (init?: RequestInit) => Response;
const png: Route = () =>
  new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "Content-Type": "image/png" } });
const lost: Route = () => {
  throw new TypeError("Network request failed");
};
const settle = () => act(async () => new Promise((done) => setTimeout(done, 300)));
const notShown = "No pudimos mostrar el QR. Inténtalo de nuevo.";

// E-P02e: a QR that cannot be drawn says so over the button, and QR is not
// left chosen (15A), so touching it again asks for the image again.
describe("a studio QR whose image does not load", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  const openForm = async (qr: Route) => {
    const released = jest.fn();
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () => jsonResponse(expiredOverview),
      "/api/v1/transfer-instructions/qr": qr,
      "DELETE /api/v1/assistant/clients/client-lucia/qr-hold": () => {
        released();
        return new Response(null, { status: 204 });
      },
    });
    await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));
    const chooseQr = async () => {
      await fireEvent.press(await screen.findByRole("radio", { name: /^QR/ }));
      await settle();
    };
    return { chooseQr, released, screen };
  };

  it.each<[string, Route]>([
    ["the server fails", () => jsonResponse({ code: "internal_error", status: 500 }, 500)],
    ["the studio's image is missing", () => jsonResponse({ code: "not_found", status: 404 }, 404)],
    ["there is no signal", lost],
  ])("says it and leaves neither way chosen when %s", async (_, qr) => {
    const { chooseQr, released, screen } = await openForm(qr);
    await chooseQr();
    expect(screen.getByText(notShown)).toBeOnTheScreen();
    expect(screen.queryByTestId("studio-qr-card")).toBeNull();
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
    expect(released).toHaveBeenCalledTimes(1);
  });

  it("draws the QR when it is touched again and loads", async () => {
    let answer = lost;
    const { chooseQr, screen } = await openForm(() => answer());
    await chooseQr();
    answer = png;
    await chooseQr();
    expect(screen.getByTestId("studio-qr-card")).toBeOnTheScreen();
    expect(screen.queryByText(notShown)).toBeNull();
  });
});

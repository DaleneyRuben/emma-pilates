import { cleanup, fireEvent, render } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library/legacy";
import * as Sharing from "expo-sharing";

import App from "../../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";
import { allRows, homeRoutes, staffPay, staffPayPath } from "./salaries-test-support";

jest.setTimeout(20_000);

const qrPath = "/api/v1/administrator/staff-members/member-statement-sofia/payout-qr";
const imageUrl = "/api/v1/administrator/payout-qrs/qr-1/image";
const qr = {
  id: "qr-1",
  uploadedAt: "2026-11-20T15:00:00.000Z",
  problem: null,
  validUntil: "2026-11-20",
  standing: "valid",
  imageUrl,
};
const jpeg = () =>
  new Response(new Uint8Array([255, 216, 255, 224]), {
    headers: { "Content-Type": "image/jpeg" },
    status: 200,
  });
const file = expect.stringMatching(/^file:\/\/\/cache\/.+\.jpg$/);

async function openQr() {
  const routes = homeRoutes({
    [staffPayPath]: () => jsonResponse(staffPay(allRows)),
    [qrPath]: () => jsonResponse({ payoutQr: qr }),
    [`${imageUrl}?variant=readable`]: jpeg,
  });
  const screen = await render(
    <App runtime={createStaffRuntime(routeFetcher(routes), "administrator")} />,
  );
  await fireEvent.press(
    await screen.findByTestId("administrator-home-salaries", {}, { timeout: 10_000 }),
  );
  await fireEvent.press(
    await screen.findByRole("button", { name: "Pagar a Sofía Mercado, Bs 450" }),
  );
  await fireEvent.press(await screen.findByRole("button", { name: "QR de cobro, Ver" }));
  await screen.findByLabelText("QR de cobro de Sofía Mercado");
  return screen;
}

// E-D36, E-D36f (inventory 3.19): the Administrator keeps her QR in Fotos or
// sends it to her bank's app, to pay from there.
describe("saving and sharing a payout QR", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.clearAllMocks();
  });

  // Tester item 6: on a 1080-wide Android phone the label wrapped; the
  // board's two-up buttons keep 8 pt inside their outline.
  it("draws the two actions with the board's tight padding", async () => {
    const screen = await openQr();

    expect(screen.getByTestId("salary-qr-save")).toHaveStyle({ paddingHorizontal: 8 });
    expect(screen.getByTestId("salary-qr-share")).toHaveStyle({ paddingHorizontal: 8 });
    // E-D36 (344u): the QR over its two buttons, with no lines.
    expect(screen.getByTestId("salary-qr-block")).not.toHaveStyle({ borderTopWidth: 1 });
  });

  it("saves the QR in Fotos and says so (E-D36f)", async () => {
    const screen = await openQr();

    await fireEvent.press(screen.getByRole("button", { name: "Guardar en fotos" }));

    expect(await screen.findByText("Guardado en Fotos")).toBeOnTheScreen();
    // CRU-023: the full strip, as the client app's.
    expect(screen.getByTestId("salary-qr-saved")).toHaveStyle({ alignSelf: "stretch" });
    // Add access only: the app never reads her photos.
    expect(MediaLibrary.requestPermissionsAsync).toHaveBeenCalledWith(true, ["photo"]);
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalledWith(file, "/9j/4A==", {
      encoding: "base64",
    });
    expect(MediaLibrary.saveToLibraryAsync).toHaveBeenCalledWith(file);
  });

  // Audit 2-155: «¿Qué problema tiene?» opens clean after it is closed.
  it("forgets a failed report when its sheet is closed", async () => {
    const screen = await openQr();

    await fireEvent.press(screen.getByTestId("salary-qr-problem"));
    await fireEvent.changeText(await screen.findByTestId("salary-qr-problem-reason"), "Borroso");
    await fireEvent.press(screen.getByTestId("salary-qr-problem-confirm"));
    const words = "No pudimos avisar el problema. Inténtalo de nuevo.";
    expect(await screen.findByText(words)).toBeOnTheScreen();

    await fireEvent.press(screen.getAllByRole("button", { name: "Cerrar" })[0]!);
    await fireEvent.press(screen.getByTestId("salary-qr-problem"));

    expect(await screen.findByTestId("salary-qr-problem-reason")).toHaveProp("value", "");
    expect(screen.queryByText(words)).toBeNull();
  });

  it("says why the QR was not saved when adding photos is not allowed", async () => {
    jest.mocked(MediaLibrary.requestPermissionsAsync).mockResolvedValueOnce({
      granted: false,
    } as never);
    const screen = await openQr();

    await fireEvent.press(screen.getByRole("button", { name: "Guardar en fotos" }));

    expect(
      await screen.findByText(
        "No pudimos guardar el QR. Permite que Emma Pilates Staff agregue fotos en Ajustes.",
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Guardado en Fotos")).toBeNull();
    expect(MediaLibrary.saveToLibraryAsync).not.toHaveBeenCalled();
  });

  it("shares the QR as an image", async () => {
    const screen = await openQr();

    await fireEvent.press(screen.getByRole("button", { name: "Compartir" }));

    await screen.findByLabelText("QR de cobro de Sofía Mercado");
    expect(Sharing.shareAsync).toHaveBeenCalledWith(file, {
      dialogTitle: "QR de cobro de Sofía Mercado",
      mimeType: "image/jpeg",
      UTI: "public.jpeg",
    });
  });

  it("says when the QR could not be shared", async () => {
    jest.mocked(Sharing.shareAsync).mockRejectedValueOnce(new Error("no_share"));
    const screen = await openQr();

    await fireEvent.press(screen.getByRole("button", { name: "Compartir" }));

    expect(
      await screen.findByText("No pudimos compartir el QR. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
  });
});

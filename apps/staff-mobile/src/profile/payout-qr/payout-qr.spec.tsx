import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, encodeBase64 } from "@pilates/mobile-core";
import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { AppState } from "react-native";

import App from "../../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";

jest.setTimeout(20_000);

const imageUpload = { loads: 0 };
jest.mock("../../uploads/load-image-upload", () => ({
  loadImageUpload: async () => {
    imageUpload.loads += 1;
    return jest.requireActual("../../uploads/image-upload");
  },
}));
jest.mock("expo-crypto", () => ({
  CryptoDigestAlgorithm: { SHA256: "SHA-256" },
  digest: async () => new Uint8Array(32).buffer,
  randomUUID: () => "idempotency-1",
}));
jest.mock("expo-image-picker", () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));
jest.mock("expo-image-manipulator", () => ({
  SaveFormat: { JPEG: "jpeg" },
  manipulateAsync: jest.fn(),
}));
jest.mock("expo-file-system/legacy", () => ({
  EncodingType: { Base64: "base64" },
  readAsStringAsync: jest.fn(),
}));

type Route = (init?: RequestInit) => Response;

const jpegBytes = new Uint8Array([255, 216, 255, 224]);
const imageUrl = "/api/v1/staff-members/current/payout-qr/qr-1/image";
const daniela = {
  id: "staff-1",
  name: "Daniela Ortiz",
  email: "daniela.ortiz@emmapilates.bo",
  phone: null,
  role: "trainer",
  branches: [{ id: "branch-1", name: "Achumani" }],
  photo: null,
};
const qrBytes = () =>
  new Response(jpegBytes, { headers: { "Content-Type": "image/jpeg" }, status: 200 });

function routes(qr: unknown, extra: Record<string, Route> = {}) {
  return {
    "/api/v1/trainer/sessions": () => jsonResponse([]),
    "/api/v1/staff-members/current": () => jsonResponse(daniela),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/staff-members/current/payout-qr": () => jsonResponse({ payoutQr: qr }),
    [`${imageUrl}?variant=readable`]: qrBytes,
    [`${imageUrl}?variant=thumbnail`]: qrBytes,
    ...extra,
  };
}

const uploadRoutes = (calls: string[]): Record<string, Route> => ({
  "POST /api/v1/uploads": (init) => {
    calls.push(`upload ${JSON.parse(String(init?.body)).purpose}`);
    return jsonResponse(
      {
        id: "asset-new",
        uploadUrl: "/api/v1/uploads/asset-new/object",
        expiresAt: "2026-11-18T15:15:00.000Z",
      },
      201,
    );
  },
  "PUT /api/v1/uploads/asset-new/object": () => {
    calls.push("put");
    return new Response(null, { status: 204 });
  },
  "POST /api/v1/uploads/asset-new/finalize": () => {
    calls.push("finalize");
    return jsonResponse({ id: "asset-new", state: "processing" }, 202);
  },
  "/api/v1/uploads/asset-new": () =>
    jsonResponse({ id: "asset-new", state: "ready", mediaType: "image/jpeg" }),
});

function pickedQr() {
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
    canceled: false,
    assets: [{ uri: "file:///qr.png", width: 1080, height: 1080 }],
  } as never);
  jest
    .mocked(ImageManipulator.manipulateAsync)
    .mockResolvedValue({ uri: "file:///qr.jpg", width: 1080, height: 1080 });
  jest.mocked(FileSystem.readAsStringAsync).mockResolvedValue(encodeBase64(jpegBytes));
}

async function openProfile(fetcher: typeof globalThis.fetch) {
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "trainer")} />);
  await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  await fireEvent.press(screen.getByTestId("tab-profile"));
  await waitFor(() => expect(screen.getByText("Daniela Ortiz")).toBeOnTheScreen());
  return screen;
}

const uploadedAt = "2026-11-28T15:00:00.000Z";
const saved = {
  id: "qr-1",
  uploadedAt,
  problem: null,
  validUntil: "2026-11-28",
  standing: "valid",
  imageUrl,
};
const flagged = (reason: string | null) => ({
  ...saved,
  problem: { reportedAt: uploadedAt, reason },
  standing: "expired",
});
const intro =
  "Administración lo usa para pagarte tu sueldo. Si tu QR tiene algún problema, te avisaremos para que subas uno nuevo.";

// FIX-072; owner, 2026-11-28 (E-M08–E-M11): no last valid day, the gallery
// only, and a problem the Administrator reports instead of an expiry.
describe("Mi QR de cobro", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.clearAllMocks();
  });

  it("shows her saved QR with its upload day and nothing at the end of the Perfil row (E-M09)", async () => {
    const screen = await openProfile(routeFetcher(routes(saved)));
    imageUpload.loads = 0;

    await fireEvent.press(await screen.findByRole("button", { name: "Tu QR de cobro" }));
    // Test session, Android retest: the first upload waited for the gallery's
    // module; opening the screen loads it before any tap.
    await waitFor(() => expect(imageUpload.loads).toBe(1));

    // E-M09: no explanation card above her QR.
    expect(await screen.findByText("Subido el sáb 28 nov")).toBeOnTheScreen();
    expect(screen.queryByText(intro)).toBeNull();
    expect(await screen.findByLabelText("Tu QR de cobro")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cambiar QR" })).toBeOnTheScreen();
    expect(screen.queryByText(/Vale hasta|Vence|Venció/)).toBeNull();
  });

  // Audit 2-195: an empty white box said nothing.
  it("offers to retry when her QR's image does not load", async () => {
    let fail = true;
    const screen = await openProfile(
      routeFetcher(
        routes(saved, {
          [`${imageUrl}?variant=readable`]: () =>
            fail ? jsonResponse({ code: "internal", status: 500 }, 500) : qrBytes(),
        }),
      ),
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Tu QR de cobro" }));

    expect(await screen.findByText("No pudimos cargar tu QR.")).toBeOnTheScreen();
    fail = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByLabelText("Tu QR de cobro")).toBeOnTheScreen();
  });

  // Audit 2-164: no value at the end reads as a QR in order.
  it("marks the Perfil row when her QR could not be read", async () => {
    const screen = await openProfile(
      routeFetcher(
        routes(saved, {
          "/api/v1/staff-members/current/payout-qr": () =>
            jsonResponse({ code: "internal", status: 500 }, 500),
        }),
      ),
    );

    expect(await screen.findByRole("button", { name: "Tu QR de cobro, —" })).toBeOnTheScreen();
  });

  // E-M09b: the QR big in a white card on the rosa 50 ground.
  it("opens her QR big in a white card on the rosa 50 ground (E-M09b)", async () => {
    const screen = await openProfile(routeFetcher(routes(saved)));
    await fireEvent.press(await screen.findByRole("button", { name: "Tu QR de cobro" }));

    await fireEvent.press(await screen.findByRole("imagebutton", { name: "Tu QR de cobro" }));

    expect(await screen.findByTestId("full-screen-image-card")).toBeOnTheScreen();
    expect(screen.getByTestId("full-screen-image-page")).toHaveStyle({
      backgroundColor: "#FAF7F2",
    });
  });

  it("says what Administration reported and asks for a new QR (E-M08)", async () => {
    const screen = await openProfile(routeFetcher(routes(flagged("No se puede leer"))));

    await fireEvent.press(
      await screen.findByRole("button", { name: "Tu QR de cobro, Tiene un problema" }),
    );

    expect(await screen.findByText("Tu QR tiene un problema")).toBeOnTheScreen();
    // E-M08 (344u): the problem and the QR stand between lines, one between the two.
    expect(screen.getByTestId("payout-qr-card")).toHaveStyle({ borderTopWidth: 0, marginTop: -10 });
    expect(screen.getByTestId("payout-qr-problem")).toHaveStyle({
      backgroundColor: "transparent",
      borderColor: "#DABDB8",
      borderRadius: 0,
    });
    // E42: opened from Perfil, the back control says so.
    expect(screen.getByRole("button", { name: "Volver a Perfil" })).toBeOnTheScreen();
    // E44: the quoted reason gets its period before «Sube…».
    expect(screen.getByText("Administración avisó: «No se puede leer.»")).toBeOnTheScreen();
    expect(screen.queryByText("Administración no lo está usando")).toBeNull();
    expect(screen.queryByText(/Sube uno nuevo/)).toBeNull();
    expect(screen.getByRole("button", { name: "Subir un QR nuevo" })).toBeOnTheScreen();
  });

  // Test session (item 4): the Perfil row said nothing of a reported problem
  // until she left Perfil and came back through another screen.
  it("shows a reported problem on the Perfil row when she comes back to the tab", async () => {
    let current: unknown = saved;
    const screen = await openProfile(
      routeFetcher({
        ...routes(saved),
        "/api/v1/staff-members/current/payout-qr": () => jsonResponse({ payoutQr: current }),
      }),
    );
    expect(await screen.findByRole("button", { name: "Tu QR de cobro" })).toBeOnTheScreen();

    current = flagged("No se puede leer");
    await fireEvent.press(screen.getByTestId("tab-agenda"));
    await fireEvent.press(screen.getByTestId("tab-profile"));

    expect(
      await screen.findByRole("button", { name: "Tu QR de cobro, Tiene un problema" }),
    ).toBeOnTheScreen();
  });

  it("shows only the problem title when no reason was given (E-M08a)", async () => {
    const screen = await openProfile(routeFetcher(routes(flagged(null))));

    await fireEvent.press(
      await screen.findByRole("button", { name: "Tu QR de cobro, Tiene un problema" }),
    );

    expect(await screen.findByText("Tu QR tiene un problema")).toBeOnTheScreen();
    expect(screen.queryByText(/Administración avisó/)).toBeNull();
  });

  it("uploads her first QR from the gallery when she taps the empty box (E-M10, E-M11)", async () => {
    pickedQr();
    const calls: string[] = [];
    let current: unknown = null;
    let finishSave: (() => void) | undefined;
    const fetcher = routeFetcher(
      routes(null, {
        ...uploadRoutes(calls),
        "/api/v1/staff-members/current/payout-qr": () => jsonResponse({ payoutQr: current }),
        "PUT /api/v1/staff-members/current/payout-qr": ((init?: RequestInit) => {
          calls.push(`set ${String(init?.body)}`);
          return new Promise<Response>((resolve) => {
            finishSave = () => {
              current = saved;
              resolve(jsonResponse({ payoutQr: current }));
            };
          });
        }) as unknown as Route,
      }),
    );
    const screen = await openProfile(fetcher);

    await fireEvent.press(await screen.findByRole("button", { name: "Tu QR de cobro, Sin subir" }));
    expect(await screen.findByText("Elige la imagen del QR de tu banco.")).toBeOnTheScreen();
    // E-M10: the dashed box draws the kit's QR grid at 40, stroke 1.7.
    const box = within(screen.getByTestId("payout-qr-empty"));
    const qrGlyph = box.getByTestId("glyph-qr", { includeHiddenElements: true });
    expect(qrGlyph).toHaveProp("width", 40);
    expect(qrGlyph).toHaveProp("strokeWidth", 1.7);
    expect(box.queryByTestId("glyph-image", { includeHiddenElements: true })).toBeNull();
    await fireEvent.press(
      screen.getByRole("button", { name: "Todavía no subiste tu QR de cobro" }),
    );

    expect(await screen.findByText("Subiendo tu QR")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Subir mi QR" })).toBeDisabled();
    // E-M11: no reason under the disabled button.
    expect(screen.queryByText("Espera a que termine de subir")).toBeNull();
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
    expect(screen.queryByText("¿Hasta cuándo vale?")).toBeNull();

    await waitFor(() => expect(finishSave).toBeDefined());
    finishSave?.();
    expect(await screen.findByText("Subido el sáb 28 nov")).toBeOnTheScreen();
    expect(calls).toEqual([
      "upload payout_qr",
      "put",
      "finalize",
      `set ${JSON.stringify({ imageAssetId: "asset-new" })}`,
    ]);
  });

  it("opens the gallery straight from «Subir mi QR» and says when saving failed", async () => {
    pickedQr();
    const screen = await openProfile(
      routeFetcher(
        routes(null, {
          ...uploadRoutes([]),
          "PUT /api/v1/staff-members/current/payout-qr": () =>
            jsonResponse({ code: "payout_qr_not_ready" }, 409),
        }),
      ),
    );

    await fireEvent.press(await screen.findByRole("button", { name: "Tu QR de cobro, Sin subir" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Subir mi QR" }));

    // E-M10a: a white aviso, radius 14, the 200 rule, words in Destructivo 14/600.
    expect(await screen.findByText("No pudimos guardar tu QR.")).toHaveStyle({
      color: "#A04640",
      fontSize: 14,
    });
    expect(screen.getByTestId("payout-qr-failure")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#DABDB8",
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
    });
    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Subir mi QR" })).toBeEnabled();
  });

  // Test session, Android: the picker closed but its photo came seconds
  // later; meanwhile the box stayed empty. Back in the app, it says so.
  it("says «Preparando foto…» from the picker's return until its photo arrives", async () => {
    let listener: ((state: string) => void) | undefined;
    const subscribe = jest.spyOn(AppState, "addEventListener").mockImplementation(((
      _type: string,
      handler: (state: string) => void,
    ) => {
      listener = handler;
      return { remove: jest.fn() };
    }) as never);
    try {
      let finishPicking: (() => void) | undefined;
      jest.mocked(ImagePicker.launchImageLibraryAsync).mockImplementation(
        () =>
          new Promise((resolve) => {
            listener?.("background");
            listener?.("active");
            finishPicking = () => resolve({ canceled: true, assets: null } as never);
          }),
      );
      const screen = await openProfile(routeFetcher(routes(null)));
      await fireEvent.press(
        await screen.findByRole("button", { name: "Tu QR de cobro, Sin subir" }),
      );
      await fireEvent.press(
        await screen.findByRole("button", { name: "Todavía no subiste tu QR de cobro" }),
      );

      expect(await screen.findByText("Preparando foto…")).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Subir mi QR" })).toBeDisabled();

      // She cancelled after all: the empty box comes back.
      finishPicking?.();
      expect(
        await screen.findByRole("button", { name: "Todavía no subiste tu QR de cobro" }),
      ).toBeOnTheScreen();
      expect(screen.queryByText("Preparando foto…")).toBeNull();
    } finally {
      subscribe.mockRestore();
    }
  });
});

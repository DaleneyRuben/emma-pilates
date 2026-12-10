import { act, cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";

import { jsonResponse, routeFetcher } from "../test-support";
import { chooseReceipt, paid, qrRoute, uploadRoutes } from "./evaluation-receipt-test-support";
import {
  availability,
  baseRoutes,
  boliviaInstant,
  firstDay,
  openProfileRow,
  page,
  upcomingEvaluation,
} from "./evaluation-test-support";

jest.setTimeout(30_000);

const paidAvailability = () => ({
  ...availability,
  days: availability.days.map((day) => ({
    ...day,
    slots: day.slots.map((entry) => ({ ...entry, ...paid })),
  })),
});

const pendingReceipt = () =>
  upcomingEvaluation("evaluation-paid", boliviaInstant(firstDay, "09:45"), {
    ...paid,
    paymentId: "payment-1",
    receiptAttached: false,
    receiptUploadable: true,
  });

// Verification finding 63, design follow-up 262: C14b and C15c.
describe("The studio QR on a paid Evaluation", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockReset();
    jest.mocked(FileSystem.readAsStringAsync).mockReset();
  });

  it("shows the QR before the receipt on a paid Confirma tu cita", async () => {
    chooseReceipt();
    const fetcher = routeFetcher(
      baseRoutes({
        "/api/v1/evaluation-slots": () => jsonResponse(paidAvailability()),
        ...qrRoute,
        ...uploadRoutes(),
      }),
    );
    const screen = await openProfileRow(fetcher, "Evaluación nutricional");
    await fireEvent.press(await screen.findByRole("button", { name: "Turno 09:45" }));

    expect(await screen.findByText("Cuesta Bs 70 · se paga por transferencia")).toBeOnTheScreen();
    expect(screen.getByText("1 · Paga con el QR del estudio")).toBeOnTheScreen();
    expect(screen.getByText("2 · Sube tu comprobante")).toBeOnTheScreen();
    // Round 2 (C10): the QR card has no «Escanéalo…» line.
    expect(screen.queryByText(/Escanéalo/)).toBeNull();
    expect(await screen.findByLabelText("Código QR del estudio")).toBeOnTheScreen();
    // C14b (round 2): the button is just off until the receipt is in, no line.
    expect(screen.queryByText("Adjunta tu comprobante para continuar")).toBeNull();
    expect(screen.getByRole("button", { name: "Confirmar evaluación" })).toBeDisabled();

    await fireEvent.press(
      screen.getByRole("button", { name: "Sube tu comprobante de transferencia" }),
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Confirmar evaluación" })).toBeEnabled();
    });
    // C14c (round 2): no «El estudio revisa tu pago…» line over the button.
    expect(screen.queryByText(/El estudio revisa tu pago/)).toBeNull();
  });

  it("keeps the free Confirma tu cita without a QR", async () => {
    const screen = await openProfileRow(
      routeFetcher(baseRoutes({ ...qrRoute })),
      "Evaluación nutricional",
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Turno 09:45" }));

    expect(await screen.findByText("Es gratis: no usa clases de tu plan")).toBeOnTheScreen();
    expect(screen.queryByText("1 · Paga con el QR del estudio")).toBeNull();
    expect(screen.queryByLabelText("Código QR del estudio")).toBeNull();
  });

  it("opens the QR and the receipt in a sheet from the next Evaluation", async () => {
    const fetcher = routeFetcher(
      baseRoutes({
        ...qrRoute,
        "/api/v1/evaluations?scope=upcoming": () => jsonResponse(page([pendingReceipt()])),
      }),
    );
    const screen = await openProfileRow(fetcher, "Evaluación nutricional");

    await fireEvent.press(
      await screen.findByRole("button", { name: "Sube tu comprobante de transferencia" }),
    );

    const sheet = within(screen.getByTestId("evaluation-receipt-sheet"));
    expect(sheet.getByText("Sube tu comprobante")).toBeOnTheScreen();
    expect(sheet.getByText("1 · Paga con el QR del estudio")).toBeOnTheScreen();
    expect(sheet.getByText("2 · Sube tu comprobante")).toBeOnTheScreen();
    // Round 2 (C10): the QR card has no «Escanéalo…» line.
    expect(sheet.queryByText(/Escanéalo/)).toBeNull();
    expect(await sheet.findByLabelText("Código QR del estudio")).toBeOnTheScreen();
    // C15c (round 2): the sheet's X, no «Volver» link.
    expect(sheet.queryByRole("button", { name: "Volver" })).toBeNull();
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar" }));

    expect(screen.queryByTestId("evaluation-receipt-sheet")).toBeNull();
    expect(jest.mocked(ImagePicker.launchImageLibraryAsync)).not.toHaveBeenCalled();
  });
  it("keeps another Evaluation's sheet open when an earlier upload finishes", async () => {
    let releasePicker: () => void = () => {};
    const pickerHeld = new Promise<void>((resolve) => {
      releasePicker = resolve;
    });
    chooseReceipt();
    const chosen = await ImagePicker.launchImageLibraryAsync();
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockImplementation(async () => {
      await pickerHeld;
      return chosen;
    });
    const attached: string[] = [];
    const second = upcomingEvaluation("evaluation-later", boliviaInstant(firstDay, "10:30"), {
      ...paid,
      paymentId: "payment-2",
      receiptAttached: false,
      receiptUploadable: true,
    });
    const fetcher = routeFetcher(
      baseRoutes({
        ...qrRoute,
        ...uploadRoutes(),
        "/api/v1/evaluations?scope=upcoming": () => jsonResponse(page([pendingReceipt(), second])),
        "POST /api/v1/evaluations/evaluation-paid/receipt": (init) => {
          attached.push(String(init?.body));
          return new Response(null, { status: 204 });
        },
      }),
    );
    const screen = await openProfileRow(fetcher, "Evaluación nutricional");
    const cardButtons = await screen.findAllByRole("button", {
      name: "Sube tu comprobante de transferencia",
    });
    await fireEvent.press(cardButtons[0]!);
    await act(async () => {
      fireEvent.press(
        within(screen.getByTestId("evaluation-receipt-sheet")).getByTestId(
          "evaluation-receipt-sheet-row",
        ),
      );
    });
    await fireEvent.press(
      within(screen.getByTestId("evaluation-receipt-sheet")).getByRole("button", {
        name: "Cerrar",
      }),
    );
    await fireEvent.press(
      screen.getAllByRole("button", { name: "Sube tu comprobante de transferencia" })[1]!,
    );
    // The second sheet waits for the first upload instead of looking ready.
    expect(
      within(screen.getByTestId("evaluation-receipt-sheet")).getByTestId(
        "evaluation-receipt-sheet-row",
      ),
    ).toBeDisabled();

    releasePicker();
    await waitFor(() => {
      expect(attached).toEqual([JSON.stringify({ imageAssetId: "asset-1" })]);
    });
    expect(screen.getByTestId("evaluation-receipt-sheet")).toBeOnTheScreen();
  });
});

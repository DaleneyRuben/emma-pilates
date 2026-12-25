import { act, cleanup, fireEvent, screen, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { jsonResponse, routeFetcher } from "../test-support";
import { baseRoutes, intent, openPlanDetail, plan } from "./purchase-test-support";

jest.setTimeout(30_000);

const first = Dimensions.get("window");
const upright = { height: 1194, width: 834 };
const sideways = { height: 834, width: 1194 };

function hold(size: { height: number; width: number }) {
  const window = { fontScale: 1, scale: 2, ...size };
  Dimensions.set({ screen: window, window });
}

const turn = (size: typeof upright) =>
  act(async () => {
    hold(size);
  });

const twoMonths = {
  ...plan,
  id: "plan-16",
  name: "Paquete de 16 clases",
  classAllowance: 16,
  durationDays: 60,
  durationMonths: 2,
  priceCentavos: 100_000,
};

const open = () =>
  openPlanDetail(
    routeFetcher({
      ...baseRoutes(0),
      "/api/v1/plans": () => jsonResponse([plan, twoMonths]),
      "POST /api/v1/purchase-intents": () => jsonResponse(intent, 201),
    }),
  );

// Tester 5-22: turning the tablet moves the page to a panel, and keeps what she did on it.
describe("Buying a Plan while the tablet turns", () => {
  beforeEach(() => hold(upright));

  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    Dimensions.set({ screen: first, window: first });
  });

  it("keeps the duration she chose", async () => {
    await open();
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Elige tu plan" }));
    await fireEvent.press(await screen.findByRole("tab", { name: /Bimestral/ }));
    expect(screen.getByTestId("plan-card-plan-16")).toBeOnTheScreen();

    await turn(sideways);
    const panel = within(screen.getByTestId("plans-panel"));
    expect(panel.getByTestId("plan-card-plan-16")).toBeOnTheScreen();
    expect(screen.queryByTestId("plan-card-plan-8")).toBeNull();

    await turn(upright);
    expect(screen.queryByTestId("plans-panel")).toBeNull();
    expect(screen.getByTestId("plan-card-plan-16")).toBeOnTheScreen();
  });

  it("keeps the QR big", async () => {
    await open();
    await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));
    await fireEvent.press(await screen.findByRole("button", { name: "Ampliar" }));
    expect(screen.getByLabelText("Código QR ampliado")).toBeOnTheScreen();

    await turn(sideways);
    expect(screen.getByTestId("payment-panel", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByLabelText("Código QR ampliado")).toBeOnTheScreen();

    await turn(upright);
    expect(screen.queryByTestId("payment-panel", { includeHiddenElements: true })).toBeNull();
    expect(screen.getByLabelText("Código QR ampliado")).toBeOnTheScreen();
  });
});

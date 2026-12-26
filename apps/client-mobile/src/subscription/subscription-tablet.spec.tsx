import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const today = boliviaCivilDate(new Date());

const fetcher = () =>
  routeFetcher({
    "/api/v1/clients/current": () =>
      jsonResponse({ id: "client-1", name: "Carla Ríos", email: "carla@example.com" }),
    "/api/v1/clients/current/subscription": () =>
      jsonResponse({
        status: "active",
        subscription: {
          id: "subscription-1",
          planName: "Trimestral 36 clases",
          originalClassAllowance: 36,
          remainingClassAllowance: 30,
          startsOn: addCivilDays(today, -6),
          endsOn: addCivilDays(today, 83),
        },
        nextSubscription: null,
        freeze: null,
        canRequestFreeze: true,
      }),
  });

async function openMiPlan() {
  const screen = await render(<App runtime={createClientRuntime(fetcher())} />);
  await waitFor(() => expect(screen.getByRole("button", { name: /^Mi plan/ })).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  await fireEvent.press(screen.getByRole("button", { name: /^Mi plan/ }));
  await waitFor(() => expect(screen.getByTestId("subscription-hero")).toBeOnTheScreen());
  return screen;
}

function windowWidth(width: number, height = 1194) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height, scale: 2, width });
}

// Follow-up 289: 12T Mi plan and Pausar plan on a tablet.
describe("Mi plan on a tablet", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("sets the ring and its button beside the rows and the details when it lies (12T)", async () => {
    windowWidth(1194, 834);
    const screen = await openMiPlan();

    const main = within(screen.getByTestId("mi-plan-main"));
    expect(main.getByRole("header", { name: "Trimestral 36 clases" })).toHaveStyle({
      fontSize: 34,
    });
    expect(main.getByText("30")).toHaveStyle({ fontSize: 104 });
    expect(main.getByRole("button", { name: "Reservar una clase" })).toBeOnTheScreen();
    const more = within(screen.getByTestId("mi-plan-more"));
    expect(more.getByText("Detalles")).toBeOnTheScreen();
    expect(more.getByRole("button", { name: "Renovar mi plan" })).toBeOnTheScreen();
  });

  it("keeps one centred column of 520 pt upright", async () => {
    windowWidth(800, 1280);
    const screen = await openMiPlan();

    expect(screen.queryByTestId("mi-plan-columns")).toBeNull();
    const column = screen.getByTestId("mi-plan-column");
    expect(column).toHaveStyle({ alignSelf: "center", maxWidth: 520 });
    expect(within(column).getByText("Detalles")).toBeOnTheScreen();

    // Pausar plan: the form in 560 pt, its button as wide (344u).
    await fireEvent.press(within(column).getByRole("button", { name: /^Pausar plan/ }));
    await waitFor(() => expect(screen.getByTestId("freeze-footer")).toBeOnTheScreen());
    const [form] = screen.getAllByTestId("tablet-column");
    const footer = screen.getByTestId("freeze-footer-column");
    expect(form).toHaveStyle({ maxWidth: 560 });
    expect(within(form!).getByTestId("freeze-calendar-card")).toBeOnTheScreen();
    expect(footer).toHaveStyle({ maxWidth: 560 });
    expect(within(footer).getByText("Enviar solicitud")).toBeOnTheScreen();
  });

  it("keeps the phone's single stack under 768 pt", async () => {
    windowWidth(390);
    const screen = await openMiPlan();

    expect(screen.queryByTestId("mi-plan-columns")).toBeNull();
    expect(screen.getByTestId("mi-plan-column")).not.toHaveStyle({ maxWidth: 520 });
    await fireEvent.press(screen.getByRole("button", { name: /^Pausar plan/ }));
    await waitFor(() => expect(screen.getByTestId("freeze-footer")).toBeOnTheScreen());
    expect(screen.queryByTestId("tablet-column")).toBeNull();
  });
});

import { act, cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse, studioRules } from "../test-support";
import {
  closePath,
  gone,
  openInicio,
  type Routes,
  sheetOf,
  studio,
} from "./open-purchase-test-support";
import { intent } from "./purchase-test-support";

jest.setTimeout(30_000);

// The test clock is Thursday 2026-10-08.
const today = "2026-10-08";
const monday = "2026-10-12";

type Purchase = typeof intent & { startsOn: string };

/** The API that keeps one open purchase, with the day it was made for. */
const shop = (extra: Routes = {}) => {
  const created: string[] = [];
  let open: Purchase | null = null;
  let closed = 0;
  const { fetcher } = studio({
    "/api/v1/purchase-intents/current": () => (open === null ? gone() : jsonResponse(open)),
    "/api/v1/studio-rules": () => jsonResponse(studioRules),
    "/api/v1/payments/current": () => jsonResponse({ code: "payment_not_found" }, 404),
    [closePath]: () => {
      open = null;
      closed += 1;
      return new Response(null, { status: 204 });
    },
    "POST /api/v1/purchase-intents": (init) => {
      if (open !== null) return jsonResponse({ code: "purchase_intent_open_exists" }, 409);
      const { startsOn } = JSON.parse(String(init?.body)) as { startsOn: string };
      created.push(startsOn);
      open = { ...intent, id: `intent-${created.length}`, startsOn };
      return jsonResponse(open, 201);
    },
    ...extra,
  });
  return { closed: () => closed, created, fetcher };
};

const pay = "plan-continue-to-payment";

/** She buys from today, goes back and chooses `day`, then pays again. */
const payAgainFrom = async (fetcher: typeof globalThis.fetch, day: string) => {
  const screen = await openInicio(fetcher);
  await fireEvent.press(screen.getByRole("button", { name: "Comprar un plan" }));
  await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));
  await fireEvent.press(await screen.findByTestId(pay));
  expect(await screen.findByText(/empieza hoy/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: /^Volver a / }));
  await fireEvent.press(await screen.findByTestId(`start-date-${day}`));
  await fireEvent.press(screen.getByTestId(pay));
  return screen;
};

describe("another start day for the purchase she has open", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("asks which day she wants, and buys again from the new one", async () => {
    const { closed, created, fetcher } = shop();
    const screen = await payAgainFrom(fetcher, monday);

    const sheet = await sheetOf(screen);
    expect(sheet.getByText("¿Qué día empieza tu plan?")).toBeOnTheScreen();
    expect(sheet.getByText("Ya tienes esta compra abierta y empieza hoy.")).toBeOnTheScreen();
    expect(closed()).toBe(0);
    const dismissed = screen.getByTestId("change-plan-sheet-modal").props.onDismiss as () => void;
    await fireEvent.press(sheet.getByRole("button", { name: "Empezar el lun 12 oct" }));
    await waitFor(() => expect(screen.queryByText("¿Qué día empieza tu plan?")).toBeNull());
    await act(async () => dismissed());

    expect(await screen.findByText(/empieza el lun 12 oct/)).toBeOnTheScreen();
    expect(closed()).toBe(1);
    expect(created).toEqual([today, monday]);
  });

  it("leaves the purchase as it was when she keeps its day", async () => {
    const { closed, created, fetcher } = shop();
    const screen = await payAgainFrom(fetcher, monday);

    const sheet = await sheetOf(screen);
    await fireEvent.press(sheet.getByRole("button", { name: "Dejarlo para hoy" }));

    expect(await screen.findByText(/empieza hoy/)).toBeOnTheScreen();
    expect(closed()).toBe(0);
    expect(created).toEqual([today]);
  });

  it("asks nothing when the day is the same", async () => {
    const screen = await payAgainFrom(shop().fetcher, today);

    expect(await screen.findByText(/empieza hoy/)).toBeOnTheScreen();
    expect(screen.queryByTestId("change-plan-sheet")).toBeNull();
  });

  it("keeps the question when the purchase cannot be closed", async () => {
    const { created, fetcher } = shop({
      [closePath]: () => jsonResponse({ code: "internal_error" }, 500),
    });
    const screen = await payAgainFrom(fetcher, monday);
    const sheet = await sheetOf(screen);
    await fireEvent.press(sheet.getByRole("button", { name: "Empezar el lun 12 oct" }));

    expect(
      await screen.findByText("No pudimos cambiar el día. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    expect(created).toEqual([today]);
  });
});

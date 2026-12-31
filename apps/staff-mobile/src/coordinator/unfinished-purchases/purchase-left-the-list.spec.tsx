import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { AppState, type AppStateStatus, Linking } from "react-native";

import App from "../../../App";
import { homeRoutes } from "../../administrator/salaries/salaries-test-support";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";
import { unfinishedPurchase } from "../../test-support/usability-fixtures";

jest.setTimeout(20_000);
jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

const heard = new Set<(state: AppStateStatus) => void>();
jest.spyOn(AppState, "addEventListener").mockImplementation((type, listener) => {
  const changed = listener as (state: AppStateStatus) => void;
  if (type === "change") heard.add(changed);
  return { remove: () => heard.delete(changed) } as unknown as ReturnType<
    typeof AppState.addEventListener
  >;
});

const path = "/api/v1/administrator/unfinished-purchases";
const brenda = unfinishedPurchase({
  expiresAt: new Date(Date.now() + 5 * 3_600_000).toISOString(),
});
const contacted = `${path}/${brenda.purchaseIntentId}/contacted`;

/** Brenda's sheet, as the list still shows her; the server answers `code` to what is done. */
async function openBrenda(code: string, refuses: "mark" | "undo" = "mark") {
  let listed = true;
  const refuse = () => {
    listed = false;
    return jsonResponse({ code, status: 409 }, 409);
  };
  const screen = await render(
    <App
      runtime={createStaffRuntime(
        routeFetcher(
          homeRoutes({
            [path]: () =>
              jsonResponse({ items: listed ? [brenda] : [], totalItems: listed ? 1 : 0 }),
            [`POST ${contacted}`]: () =>
              refuses === "mark" ? refuse() : new Response(null, { status: 204 }),
            [`DELETE ${contacted}`]: refuse,
          }),
        ),
        "administrator",
      )}
    />,
  );
  await fireEvent.press(await screen.findByTestId("administrator-home-contacts"));
  await fireEvent.press(await screen.findByRole("tab", { name: /^Compras sin terminar/ }));
  await fireEvent.press(
    await screen.findByTestId(`unfinished-purchase-${brenda.purchaseIntentId}`),
  );
  const sheet = within(await screen.findByTestId("unfinished-purchase-sheet"));
  return { screen, sheet };
}

type Screen = Awaited<ReturnType<typeof openBrenda>>["screen"];
const expectGone = async (screen: Screen) => {
  expect(await screen.findByText("Ya no está en la lista.")).toBeOnTheScreen();
  expect(screen.queryByText("Reintentar")).toBeNull();
  expect(screen.queryByText(/^No pudimos/)).toBeNull();
  await waitFor(() => {
    expect(screen.queryByTestId("unfinished-purchase-sheet")).toBeNull();
    expect(screen.queryByTestId(`unfinished-purchase-${brenda.purchaseIntentId}`)).toBeNull();
  });
};

// V08-20: she sent her receipt, or somebody closed it; trying again changes nothing.
describe("an unfinished purchase that left the list meanwhile", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    heard.clear();
  });

  it.each(["purchase_intent_not_open", "purchase_intent_not_found"])(
    "is said so from her sheet, and the list is read again (%s)",
    async (code) => {
      const { screen, sheet } = await openBrenda(code);
      await fireEvent.press(sheet.getByRole("button", { name: "Contactada" }));
      await expectGone(screen);
    },
  );

  it("is said so from the notice after WhatsApp", async () => {
    const { screen, sheet } = await openBrenda("purchase_intent_not_open");
    await fireEvent.press(sheet.getByRole("button", { name: /^WhatsApp a / }));
    for (const state of ["background", "active"] as const) {
      await act(async () => heard.forEach((listener) => listener(state)));
    }
    await fireEvent.press(await screen.findByRole("button", { name: "Marcar" }));
    await expectGone(screen);
  });

  it("is said so when undoing the mark", async () => {
    const { screen, sheet } = await openBrenda("purchase_intent_not_open", "undo");
    await fireEvent.press(sheet.getByRole("button", { name: "Contactada" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Deshacer" }));
    await expectGone(screen);
  });
});

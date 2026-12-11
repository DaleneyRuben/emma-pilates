import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { jsonResponse } from "../test-support";
import { assistantRoutes, invitation, newClient, openClientSearch } from "./assistant-fixtures";

jest.setTimeout(20_000);

const searchField = "Nombre, teléfono o correo";

// Tester 5b (iPad): a Client created from an empty search leaves no stale
// «No encontramos a nadie» beside her ficha.
describe("the tablet search after creating a Client from it", () => {
  beforeEach(() => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
  });

  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("clears the search beside her new ficha", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "POST /api/v1/assistant/client-invitations": () =>
        jsonResponse({ status: "invited", clientId: "client-new", email: "ana@example.com" }, 201),
      "/api/v1/assistant/clients/client-new": () =>
        jsonResponse({
          client: newClient,
          subscription: { status: "none", subscription: null },
          nextBooking: null,
          recentHistory: [],
          creditAvailableCentavos: 0,
        }),
      "/api/v1/assistant/client-invitations/client-new": () => jsonResponse(invitation),
    });

    await fireEvent.changeText(screen.getByPlaceholderText(searchField), "zz");
    await fireEvent.press(await screen.findByTestId("client-search-empty-new-client"));
    await waitFor(() => expect(screen.getByLabelText("Nueva clienta")).toBeOnTheScreen());
    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Ana Nueva");
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@example.com");
    await fireEvent.changeText(screen.getByLabelText("Celular"), "70000001");
    await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() => expect(screen.getByLabelText("Ana Nueva")).toBeOnTheScreen());
    expect(screen.getByPlaceholderText(searchField)).toHaveProp("value", "");
    expect(screen.queryByText("No encontramos a nadie")).toBeNull();
  });
});

import { act, cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { jsonResponse } from "../test-support";
import { assistantRoutes, lucia, openClientSearch } from "./assistant-fixtures";

jest.setTimeout(20_000);

// MOB-046: each contact line stays on one trimmed line, so the split view's
// 344 pt column never wraps it. Audit SG-16 (E-S03, E-C02): the phone and the
// email are two quiet lines under the name.
describe("Assistant search result contact", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("puts the phone and the email on two trimmed lines", async () => {
    const screen = await openClientSearch(assistantRoutes());

    await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "luc");
    await waitFor(() => {
      expect(screen.getByText("🇧🇴 +591 70011001")).toBeOnTheScreen();
    });

    // STA-031: the quiet line may wrap with large letters.
    for (const [line, lines] of [
      ["🇧🇴 +591 70011001", 2],
      ["lucia@example.com", 1],
    ] as const) {
      const contact = screen.getByText(line);
      expect(contact).toHaveProp("numberOfLines", lines);
      expect(contact).toHaveProp("ellipsizeMode", "tail");
      expect(contact).toHaveStyle({ fontSize: 14 });
    }
    expect(screen.queryByText("🇧🇴 +591 70011001 · lucia@example.com")).toBeNull();
  });

  // STA-026: beside «Pendiente» the phone took two lines and the email was cut.
  it("puts the tag under her data with large letters on a narrow phone", async () => {
    const window = Dimensions.get("window");
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "/api/v1/assistant/clients?query=luc": () =>
        jsonResponse([{ ...lucia, accountStatus: "pending" }]),
    });
    await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "luc");
    const row = await screen.findByTestId(`client-result-${lucia.id}`);
    const foot = `client-result-${lucia.id}-foot`;
    expect(within(row).getByText("Pendiente")).toBeOnTheScreen();
    expect(screen.queryByTestId(foot)).toBeNull();

    await act(() => Dimensions.set({ window: { ...window, fontScale: 1.3, width: 320 } }));
    expect(within(screen.getByTestId(foot)).getByText("Pendiente")).toBeOnTheScreen();
    await act(() => Dimensions.set({ window }));
  });
});

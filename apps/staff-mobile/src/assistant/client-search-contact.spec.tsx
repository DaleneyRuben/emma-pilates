import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { assistantRoutes, openClientSearch } from "./assistant-fixtures";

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
});

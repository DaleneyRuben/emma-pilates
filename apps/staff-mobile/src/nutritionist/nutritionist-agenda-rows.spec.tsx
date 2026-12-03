import { cleanup, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { routeFetcher, jsonResponse } from "../test-support";
import { entry, inDays, openApp, page, routes } from "./nutritionist-test-support";

jest.setTimeout(20_000);

// MOB-042: S15's row is a Lora time column, the Client over the kind; since
// E5 B the first appointment is the block and the rows come under «Después».
describe("Nutritionist agenda rows", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("draws the agenda row as the frame does", async () => {
    const screen = await openApp(
      routeFetcher(
        routes({
          "/api/v1/nutritionist/evaluations": () =>
            jsonResponse(
              page([
                entry("eval-0", inDays(0), "23:00", "Carla Prueba", "follow_up"),
                {
                  ...entry("eval-2", inDays(0), "23:30", "Lucía Justiniano", "follow_up"),
                  paymentConfirmed: true,
                },
                entry("eval-1", inDays(1), "09:00", "Valeria Áñez", "first"),
              ]),
            ),
        }),
      ),
    );

    await waitFor(() => {
      expect(screen.getByText("Valeria Áñez")).toBeOnTheScreen();
    });
    // Audit SF-12 (E-N01): the start in Lora 18 (`titulo-lista`) and its length;
    // another day's date leads the time column, so the quiet line keeps the kind.
    expect(screen.getByText("Mañana · 09:00")).toHaveStyle({
      fontFamily: "Lora_500Medium",
      fontSize: 18,
    });
    // MOB-074 walk: the time never wraps in its column.
    expect(screen.getByText("Mañana · 09:00")).toHaveProp("numberOfLines", 1);
    expect(screen.getAllByText("45 min")[0]).toHaveStyle({ color: "#93615D", fontSize: 13 });
    expect(screen.getByText("Valeria Áñez")).toHaveStyle({ color: "#93615D", fontSize: 16 });
    expect(screen.getByText("Primera evaluación")).toHaveStyle({
      color: "#93615D",
      fontSize: 13,
    });
    expect(screen.getByLabelText("Mañana · 09:00 Valeria Áñez")).toBeOnTheScreen();
    // Today's card keeps the hour alone and says «Hoy» on the quiet line.
    expect(screen.getByText("23:30")).toHaveStyle({ fontSize: 18 });
    expect(screen.getByText("Hoy · Seguimiento · Pagada")).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("cancel-evaluation-eval-1")).getByText("Cancelar evaluación"),
    ).toHaveStyle({ color: "#93615D" });
  });
});

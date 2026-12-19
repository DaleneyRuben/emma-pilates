import { cleanup, waitFor } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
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
                entry("eval-1", inDays(2), "09:00", "Valeria Áñez", "first"),
              ]),
            ),
        }),
      ),
    );

    await waitFor(() => {
      expect(screen.getByText("Valeria Áñez")).toBeOnTheScreen();
    });
    // Redesign E-N01: the column holds the hour alone in Crimson 22 (`hora-lista`, 344e)
    // and its length; the quiet line carries the day and the kind.
    expect(screen.getByText("09:00")).toHaveStyle({
      fontFamily: "CrimsonPro_600SemiBold",
      fontSize: 22,
    });
    expect(screen.getByText("09:00")).toHaveProp("numberOfLines", 1);
    expect(screen.getAllByText("45 min")[0]).toHaveStyle({ color: "#4A4A4A", fontSize: 14 });
    expect(screen.getByText("Valeria Áñez")).toHaveStyle({ color: "#4A4A4A", fontSize: 16 });
    expect(screen.getByText(`${formatListDate(inDays(2))} · Primera evaluación`)).toHaveStyle({
      color: "#4A4A4A",
      fontSize: 14,
    });
    expect(screen.getByLabelText("09:00 Valeria Áñez")).toBeOnTheScreen();
    // Today's card says «Hoy»; the payment word and the cancel are gone (§5, 2.5).
    expect(screen.getByText("23:30")).toHaveStyle({ fontSize: 22 });
    expect(screen.getByText("Hoy · Seguimiento")).toBeOnTheScreen();
    expect(screen.queryByText(/Pagada/)).toBeNull();
    expect(screen.queryByText("Cancelar evaluación")).toBeNull();
  });
});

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
    // The board's 60: at 56 an iPhone cut the hour to «09:…».
    expect(screen.getByText("09:00").parent).toHaveStyle({ minWidth: 60 });
    expect(screen.getAllByText("45 min")[0]).toHaveStyle({ color: "#4A4A4A", fontSize: 14 });
    expect(screen.getByText("Valeria Áñez")).toHaveStyle({ color: "#4A4A4A", fontSize: 16 });
    expect(screen.getByText(`${formatListDate(inDays(2))} · Primera evaluación`)).toHaveStyle({
      color: "#4A4A4A",
      fontSize: 14,
    });
    // A screen reader hears the length, the day and the kind too, in the card and the rows.
    expect(
      screen.getByLabelText(
        `09:00, 45 min, Valeria Áñez, ${formatListDate(inDays(2))} · Primera evaluación`,
      ),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Próxima cita, Hoy · 23:00, Carla Prueba, Seguimiento · 45 min"),
    ).toBeOnTheScreen();
    // Today's card says «Hoy»; the payment word and the cancel are gone (§5, 2.5).
    expect(screen.getByText("23:30")).toHaveStyle({ fontSize: 22 });
    expect(screen.getByText("Hoy · Seguimiento")).toBeOnTheScreen();
    expect(screen.queryByText(/Pagada/)).toBeNull();
    expect(screen.queryByText("Cancelar evaluación")).toBeNull();
    // 344u: one line between two appointments, and the week on a closed card.
    const [first, second] = screen.getAllByTestId("later-appointment");
    expect(first).toHaveStyle({ borderTopWidth: 1 });
    expect(second).toHaveStyle({ borderTopWidth: 0, marginTop: -12 });
    expect(screen.getByTestId("agenda-week-card")).toHaveStyle({
      borderRadius: 20,
      borderWidth: 1,
      paddingHorizontal: 12,
    });
  });
});

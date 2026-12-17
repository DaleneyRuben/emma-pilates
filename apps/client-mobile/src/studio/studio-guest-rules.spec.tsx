import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { openProfile, readRoutes } from "../profile/profile-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const guestPass = {
  status: "active",
  subscription: {
    id: "subscription-guest",
    planName: "Pase de invitada",
    originalClassAllowance: 1,
    remainingClassAllowance: 1,
    startsOn: "2026-09-11",
    endsOn: "2026-10-11",
    guestPass: { usedClassStartsAt: null },
  },
};
const guestRoutes = {
  ...readRoutes,
  "/api/v1/clients/current/subscription": () => jsonResponse(guestPass),
  "/api/v1/branches": () => jsonResponse([]),
};

afterEach(async () => {
  await cleanup();
  clearMobileQueryCache();
});

// Follow-up 337c/337e (owner): a guest has no plan a class returns to, so the
// rules and the welcome speak of her pass (C28b, C27b).
describe("the studio's rules for a guest", () => {
  it("speaks of her pass and leaves the plan's rules for later (C28b)", async () => {
    const screen = await openProfile(createClientRuntime(routeFetcher(guestRoutes)));
    await fireEvent.press(screen.getByRole("button", { name: /^El estudio/ }));
    await fireEvent.press(
      await screen.findByRole("button", { name: /^Cómo funciona el estudio/ }),
    );

    await waitFor(() =>
      expect(screen.getByText("Si cancelas después, la pierdes")).toBeOnTheScreen(),
    );
    expect(screen.getByText("Así podrás reservar otra clase con tu pase.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Si faltas, pierdes tu clase de invitada")).toBeOnTheScreen();
    expect(screen.getByText("Cuando compres tu plan, verás aquí sus reglas")).toBeOnTheScreen();
    for (const gone of [
      "La clase vuelve a tu plan.",
      "Si cancelas después, se descuenta",
      "Si faltas, la clase se descuenta",
      "Sin límite de clases por semana",
      "Congela tu plan una vez",
    ]) {
      expect(screen.queryByText(gone)).toBeNull();
    }
  });

  it("says what an on-time cancel keeps in the welcome (C27b)", async () => {
    const screen = await openProfile(
      createClientRuntime(
        routeFetcher({
          ...guestRoutes,
          "/api/v1/clients/current/home": () =>
            jsonResponse({
              welcomeSeen: false,
              attendedThisWeek: 0,
              hasBooked: false,
              firstClass: null,
            }),
        }),
      ),
    );

    await waitFor(() =>
      expect(screen.getByText("Bienvenida a Emma Pilates Studio")).toBeOnTheScreen(),
    );
    await waitFor(() =>
      expect(screen.getByText("Así podrás reservar otra clase con tu pase.")).toBeOnTheScreen(),
    );
    expect(screen.queryByText("Así la clase vuelve a tu plan.")).toBeNull();
  });
});

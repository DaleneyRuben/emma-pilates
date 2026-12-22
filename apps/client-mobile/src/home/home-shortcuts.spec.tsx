import { cleanup, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { LockedShortcutRow } from "./home-shortcuts";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const hidden = { includeHiddenElements: true };

const profile = {
  id: "client-1",
  name: "Lucía Fernández",
  email: "lucia@example.com",
  phone: null,
  referralCode: "REF-LUCIA",
};

const active = {
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Paquete de 8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 5,
    startsOn: "2026-09-11",
    endsOn: "2026-10-11",
  },
};

const promotion = {
  id: "promotion-1",
  headline: "Noviembre en Reformer",
  description: "Trae a una amiga y las dos entrenan juntas el sábado.",
  image: {
    sources: [
      {
        url: "/api/v1/promotion-images/asset-1/promotion_1440/version-1",
        mediaType: "image/webp",
        width: 1440,
        height: 810,
      },
    ],
  },
};

async function openHome(subscription: unknown) {
  const screen = await render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          "/api/v1/clients/current": () => jsonResponse(profile),
          "/api/v1/clients/current/subscription": () => jsonResponse(subscription),
          "/api/v1/promotions": () => jsonResponse([promotion]),
        }),
      )}
    />,
  );
  await waitFor(() => {
    expect(screen.getByText("Hola, Lucía")).toBeOnTheScreen();
  });
  return screen;
}

// Rosa Emma C02s, C02b: «Accesos rápidos» as a Lora 24 section of white
// tiles with the icon on a 50 disc; without a Plan the booking row is a
// locked soft inset. FIX-082: with a Plan, «Reservar una clase» left the
// tiles for the solid button.
describe("Client Home shortcut tiles", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // 1.7.0 C02 (`acceso`): two closed Rosa empolvado tiles of radius 20 with
  // cacao text, the icon on a 100 disc, under a titulo-lista section title.
  it("draws two closed rose tiles with the icon on a 100 disc beside the label", async () => {
    const screen = await openHome(active);

    expect(screen.getByText("Accesos rápidos")).toHaveStyle({
      color: "#4A4A4A",
      fontFamily: "CrimsonPro_600SemiBold",
      fontSize: 20,
    });
    for (const label of ["Evaluación nutricional", "Invita a una amiga"]) {
      expect(screen.getByRole("button", { name: label })).toHaveStyle({
        backgroundColor: "#DABDB8",
        borderRadius: 20,
        padding: 12,
      });
      expect(screen.getByRole("button", { name: label })).toHaveStyle({ flexDirection: "row" });
      expect(screen.getByText(label)).toHaveStyle({
        color: "#6A4643",
        fontFamily: "FiraSans_500Medium",
        fontSize: 14,
      });
    }
    expect(screen.getAllByTestId("shortcut-disc")[0]).toHaveStyle({
      backgroundColor: "#EFE1DD",
      width: 40,
    });
    expect(screen.getByTestId("glyph-leaf", hidden)).toHaveProp("stroke", "#6A4643");
    expect(screen.getByTestId("glyph-leaf", hidden)).toHaveProp("width", 20);
    expect(screen.getByTestId("glyph-heart", hidden)).toHaveProp("width", 20);
    expect(screen.getByTestId("shortcut-tiles")).toHaveStyle({ flexDirection: "row", gap: 10 });
  });

  // Follow-up 294 §2 (C02b): without a Plan she may look at everything, so
  // both rows are ordinary white rows with a chevron and no lock.
  it("opens the schedule from an ordinary row without a Plan (C02b)", async () => {
    const screen = await openHome({ status: "none", subscription: null });

    const row = screen.getByRole("button", { name: "Reservar una clase" });
    expect(row).toBeEnabled();
    expect(row).toHaveStyle({ flexDirection: "row" });
    // Audit row 18: the rows share one white card, a hairline between them.
    expect(screen.getByTestId("shortcut-rows")).toHaveStyle({ backgroundColor: "transparent" });
    expect(screen.getAllByTestId("shortcut-divider")).toHaveLength(1);
    // Round 2 (C02b, 02Tb): one line per row, no note under the label.
    expect(screen.queryByText("Mira los horarios")).toBeNull();
    expect(screen.queryByText("Necesitas un plan activo")).toBeNull();
    expect(screen.queryByTestId("shortcut-lock", hidden)).toBeNull();
    expect(screen.getAllByTestId("shortcut-row-chevron", hidden)).toHaveLength(2);
    // Audit CB-16 (C02b fila): gap 10, padding 10/12, min-height 48, a 16 pt chevron.
    expect(row).toHaveStyle({ gap: 10, minHeight: 48, paddingHorizontal: 12, paddingVertical: 10 });
    expect(screen.getAllByTestId("shortcut-row-chevron", hidden)[0]).toHaveProp("width", 16);
    expect(screen.queryByText("Agenda tu cita")).toBeNull();
    // Walkthrough n.º 22 (C02b): only a paid plan can give a free class.
    expect(screen.queryByRole("button", { name: "Invita a una amiga" })).toBeNull();
    expect(screen.queryByText("Su primera clase es gratis")).toBeNull();
    expect(screen.getByRole("button", { name: "Evaluación nutricional" })).toHaveStyle({
      flexDirection: "row",
    });
  });

  it("leaves «Accesos rápidos» out for a guest-pass holder, her card before the promotions (C02f)", async () => {
    const screen = await openHome({
      status: "active",
      subscription: {
        ...active.subscription,
        planName: "Pase de invitada",
        originalClassAllowance: 1,
        remainingClassAllowance: 0,
        guestPass: { usedClassStartsAt: null, hostFirstName: "Lucía", hostInitials: "LF" },
      },
    });

    await waitFor(() => expect(screen.getByText("Te invitó Lucía")).toBeOnTheScreen());
    expect(screen.queryByText("Accesos rápidos")).toBeNull();
    await waitFor(() => expect(screen.getByTestId("promotions-carousel")).toBeOnTheScreen());
    const order = screen
      .getAllByTestId(/^(home-guest-pass-card|promotions-carousel)$/)
      .map((node) => node.props.testID as string);
    expect(order).toEqual(["home-guest-pass-card", "promotions-carousel"]);
  });
});

// Audit CB-16 (C02c): the locked row has the same compact padding and an 18 pt padlock.
describe("LockedShortcutRow", () => {
  it("draws the compact fila with an 18 pt lock", async () => {
    const screen = await render(
      <LockedShortcutRow label="Reservar una clase" note="En revisión" />,
    );
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toHaveStyle({
      gap: 10,
      minHeight: 48,
      paddingHorizontal: 12,
      paddingVertical: 10,
    });
    expect(screen.getByTestId("shortcut-lock", hidden)).toHaveProp("width", 18);
  });
});

import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import {
  addCivilDays,
  boliviaCivilDate,
  clearMobileQueryCache,
  illustrations,
} from "@pilates/mobile-core";
import { Dimensions, StyleSheet } from "react-native";

import App from "../../App";
import { payment } from "../payments/purchase-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const hidden = { includeHiddenElements: true };
const today = boliviaCivilDate(new Date());
const guest = (usedClassStartsAt: string | null) => ({
  status: "active",
  subscription: {
    id: "subscription-guest",
    planName: "Pase de invitada",
    originalClassAllowance: 1,
    remainingClassAllowance: 0,
    startsOn: today,
    endsOn: addCivilDays(today, 30),
    guestPass: { usedClassStartsAt, hostFirstName: "Lucía", hostInitials: "LF" },
  },
});
const promotion = {
  id: "promotion-1",
  headline: "Trae a una amiga",
  description: "Su primera clase es gratis.",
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

async function openHome(
  [width, height]: readonly [number, number],
  routes: Parameters<typeof routeFetcher>[0] = {},
  title = "Hola, Gilian",
) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height, scale: 2, width });
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () =>
      jsonResponse({
        id: "client-1",
        name: "Gilian Tejada",
        email: "gilian@example.com",
        phone: "+59170000000",
        referralCode: "REF-GILIAN",
      }),
    "/api/v1/clients/current/subscription": () =>
      jsonResponse({ status: "none", subscription: null }),
    ...routes,
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(() => expect(screen.getAllByText(title)[0]).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  return screen;
}

const phone = [390, 844] as const;
const standing = [834, 1194] as const;
const lying = [1194, 834] as const;

// Follow-up 360 (C02b, C02d, C02f, 02Tb, 02Tg): Inicio's one big drawing.
describe("Inicio's big drawing", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it.each([[phone], [standing], [lying]])(
    "draws the woman of the logo and one solid button at %j",
    async (window) => {
      const screen = await openHome(window);

      const card = within(await screen.findByTestId("home-purchase-card"));
      expect(card.getByTestId("home-figure", hidden)).toHaveProp("source", illustrations.home);
      // Decorative: a screen reader goes from the greeting to the words.
      expect(card.queryByTestId("home-figure")).toBeNull();
      expect(screen.getByText("Hola, Gilian")).toHaveStyle({ fontSize: 34 });
      expect(card.getByText("Elige tu plan y empieza a moverte")).toHaveStyle({ fontSize: 20 });
      expect(card.getByText("Accesos rápidos")).toBeOnTheScreen();
      await fireEvent.press(card.getByRole("button", { name: "Comprar un plan" }));
      await waitFor(() => expect(screen.queryByTestId("home-purchase-card")).toBeNull());
    },
  );

  it("stands the words beside the drawing on a lying tablet only", async () => {
    const column = async (window: readonly [number, number]) => {
      const screen = await openHome(window);
      const { style } = (await screen.findByTestId("home-column")).props;
      await cleanup();
      clearMobileQueryCache();
      return StyleSheet.flatten(style) as { marginLeft?: number; maxWidth?: number };
    };
    expect(await column(lying)).toMatchObject({ marginLeft: 610, width: 460 });
    expect(await column(standing)).toMatchObject({ alignSelf: "center", maxWidth: 460 });
  });

  it("keeps the promotions inside the column beside the drawing", async () => {
    const screen = await openHome(lying, { "/api/v1/promotions": () => jsonResponse([promotion]) });
    await waitFor(() => expect(screen.getByTestId("promotions-carousel")).toBeOnTheScreen());
    expect(StyleSheet.flatten(screen.getByTestId("promotions-carousel").props.style)).toMatchObject(
      { marginHorizontal: -16 },
    );
  });

  it("leads the rejected receipt's button with the upload icon (C02d)", async () => {
    const screen = await openHome(phone, {
      "/api/v1/payments/current": () =>
        jsonResponse({ ...payment, state: "rejected", rejectionReason: "El monto no coincide." }),
    });
    const button = await screen.findByRole("button", { name: "Subir otro comprobante" });
    expect(within(button).getByTestId("button-icon-upload", hidden)).toBeTruthy();
  });

  // Follow-up 380: the rolled mat with its bow, and no arch.
  it("draws the gifted mat for the guest on a phone", async () => {
    const screen = await openHome(phone, {
      "/api/v1/clients/current/subscription": () => jsonResponse(guest(null)),
    });
    const card = within(await screen.findByTestId("home-guest-pass-card"));
    expect(card.getByTestId("home-figure", hidden)).toHaveProp("source", illustrations.giftedMat);
    expect(card.queryByTestId("home-arch", hidden)).toBeNull();
    expect(screen.queryByTestId("ground-decoration-rama", hidden)).toBeNull();
    expect(card.getByText("Te invitó Lucía")).toBeOnTheScreen();
    expect(screen.queryByText("Accesos rápidos")).toBeNull();
  });

  it.each([standing, lying])("draws the guest inside her arch at %i × %i", async (...window) => {
    const screen = await openHome(window, {
      "/api/v1/clients/current/subscription": () => jsonResponse(guest(null)),
    });
    const card = within(await screen.findByTestId("home-guest-pass-card"));
    const arch = within(card.getByTestId("home-arch", hidden));
    expect(arch.getByTestId("home-figure", hidden)).toHaveProp("source", illustrations.guestClass);
    // Follow-up 373: the drawing has its own leaves.
    expect(screen.queryByTestId("ground-decoration-rama", hidden)).toBeNull();
    expect(card.getByText("Te invitó Lucía")).toBeOnTheScreen();
    // C02f: the guest has no shortcuts.
    expect(screen.queryByText("Accesos rápidos")).toBeNull();
  });

  // Follow-up 376: alone, the board's drawing would push her button under the tab bar.
  it("leaves the tab bar its room under the guest's button on an iPhone SE", async () => {
    const screen = await openHome([375, 667], {
      "/api/v1/clients/current/subscription": () => jsonResponse(guest(null)),
    });
    const card = within(await screen.findByTestId("home-guest-pass-card"));
    const drawing = StyleSheet.flatten(card.getByTestId("home-drawing", hidden).props.style);
    expect(drawing.height).toBeLessThan(230);
  });

  it("offers a Plan once her free class is over (C02f2)", async () => {
    const screen = await openHome(phone, {
      "/api/v1/clients/current/subscription": () =>
        jsonResponse(guest(`${addCivilDays(today, -2)}T14:00:00.000Z`)),
    });
    const card = within(await screen.findByTestId("home-guest-pass-card"));
    expect(card.getByTestId("home-figure", hidden)).toHaveProp("source", illustrations.giftedMat);
    expect(card.getByText("Clase de invitada usada")).toBeOnTheScreen();
    expect(card.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
  });

  // Decided by the owner's orchestrator, 2026-12-24: her booked free class is not a used one.
  describe("with her free class booked and still ahead", () => {
    const startsAt = `${addCivilDays(today, 2)}T14:00:00.000Z`;
    const booked = {
      id: "booking-1",
      kind: "booking",
      sessionId: "session-1",
      status: "booked",
      startsAt,
      endsAt: `${addCivilDays(today, 2)}T15:00:00.000Z`,
      classTypeName: "Mat Pilates",
      trainerName: "Camila Rojas",
      branchName: "Centro",
    };
    const later = {
      ...guest(startsAt),
      nextSubscription: {
        id: "subscription-next",
        planName: "8 clases",
        originalClassAllowance: 8,
        remainingClassAllowance: 8,
        startsOn: addCivilDays(today, 40),
        endsOn: addCivilDays(today, 70),
      },
    };

    it.each([
      ["a phone", phone, guest(startsAt)],
      ["a tablet", lying, guest(startsAt)],
      ["a phone, with a Plan bought", phone, later],
    ])("shows only that class, as the main card, on %s", async (_name, window, view) => {
      const screen = await openHome(window, {
        "/api/v1/clients/current/subscription": () => jsonResponse(view),
        "/api/v1/bookings": () => jsonResponse([booked]),
      });

      expect(await screen.findByTestId("home-next-class-link")).toBeOnTheScreen();
      expect(screen.queryByTestId("home-guest-pass-card")).toBeNull();
      expect(screen.queryByText("Clase de invitada usada")).toBeNull();
      expect(screen.queryByText("Tu clase de invitada ya se usó.")).toBeNull();
      expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
    });

    // Cancelled too late: the pass still names that class, but she holds no booking of it.
    it("says the class was used once she cancelled it too late", async () => {
      const screen = await openHome(phone, {
        "/api/v1/clients/current/subscription": () => jsonResponse(guest(startsAt)),
        "/api/v1/bookings": () => jsonResponse([]),
      });

      const card = within(await screen.findByTestId("home-guest-pass-card"));
      expect(card.getByText("Clase de invitada usada")).toBeOnTheScreen();
      expect(card.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    });

    it("keeps saying so while her bookings are read again", async () => {
      let asked = 0;
      const screen = await openHome(phone, {
        "/api/v1/clients/current/subscription": () => jsonResponse(guest(startsAt)),
        "/api/v1/bookings": (() => {
          asked += 1;
          return asked === 1 ? jsonResponse([]) : new Promise<Response>(() => undefined);
        }) as never,
      });
      await screen.findByText("Clase de invitada usada");

      const [refreshControl] = screen.getByTestId("home-scroll").children;
      await fireEvent(refreshControl as Parameters<typeof fireEvent>[0], "refresh");

      await waitFor(() => expect(asked).toBeGreaterThan(1));
      expect(screen.getByText("Clase de invitada usada")).toBeOnTheScreen();
      expect(screen.queryByLabelText("Cargando inicio")).toBeNull();
    });

    it("shows her moved class before the pass names its new hour", async () => {
      const moved = {
        ...booked,
        startsAt: `${addCivilDays(today, 3)}T14:00:00.000Z`,
        endsAt: `${addCivilDays(today, 3)}T15:00:00.000Z`,
        subscriptionId: "subscription-guest",
      };
      const screen = await openHome(phone, {
        "/api/v1/clients/current/subscription": () => jsonResponse(guest(startsAt)),
        "/api/v1/bookings": () => jsonResponse([moved]),
      });

      expect(await screen.findByTestId("home-next-class-link")).toBeOnTheScreen();
      expect(screen.queryByText("Clase de invitada usada")).toBeNull();
      expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
    });

    it("shows the Plan she bought once she cancelled it too late", async () => {
      const screen = await openHome(phone, {
        "/api/v1/clients/current/subscription": () => jsonResponse(later),
        "/api/v1/bookings": () => jsonResponse([]),
      });

      const card = within(await screen.findByTestId("home-guest-pass-card"));
      expect(card.getByText("Tu plan · 8 clases")).toBeOnTheScreen();
      expect(card.getByText("Tu clase de invitada ya se usó.")).toBeOnTheScreen();
    });

    it("keeps Inicio in place while «Reintentar» asks for her bookings again", async () => {
      let asked = 0;
      const screen = await openHome(phone, {
        "/api/v1/clients/current/subscription": () => jsonResponse(guest(startsAt)),
        "/api/v1/bookings": (() => {
          asked += 1;
          return asked === 1 ? jsonResponse({}, 500) : new Promise<Response>(() => undefined);
        }) as never,
      });
      await screen.findByText("No pudimos cargar tus reservas.");

      await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));

      await waitFor(() => expect(asked).toBeGreaterThan(1));
      expect(screen.getByText("Hola, Gilian")).toBeOnTheScreen();
      expect(screen.queryByLabelText("Cargando inicio")).toBeNull();
    });

    it("keeps Inicio loading until her bookings arrive", async () => {
      let answer: (response: Response) => void = () => undefined;
      const waiting = new Promise<Response>((resolve) => (answer = resolve));
      const screen = await openHome(
        phone,
        {
          "/api/v1/clients/current/subscription": () => jsonResponse(guest(startsAt)),
          "/api/v1/bookings": (() => waiting) as never,
        },
        "Inicio",
      );
      // Everything else has answered by then.
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 300));
      });
      expect(screen.getByLabelText("Cargando inicio")).toBeOnTheScreen();
      expect(screen.queryByText("Hola, Gilian")).toBeNull();

      await act(async () => answer(jsonResponse([booked])));
      expect(await screen.findByTestId("home-next-class-link")).toBeOnTheScreen();
    });

    it.each([
      ["the server fails", () => jsonResponse({}, 500)],
      [
        "there is no connection",
        () => {
          throw new TypeError("Network request failed");
        },
      ],
    ])("says her bookings did not load when %s", async (_name, bookings) => {
      const screen = await openHome(phone, {
        "/api/v1/clients/current/subscription": () => jsonResponse(guest(startsAt)),
        "/api/v1/bookings": bookings,
      });

      expect(
        await screen.findByText("No pudimos cargar tus reservas.", {}, { timeout: 10_000 }),
      ).toBeOnTheScreen();
      expect(screen.queryByText("Clase de invitada usada")).toBeNull();
    });
  });
});

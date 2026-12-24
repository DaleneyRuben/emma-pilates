import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { Linking } from "react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { openProfile, readRoutes, mockTabletWindow } from "../profile/profile-test-support";
import { createClientRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";

jest.setTimeout(20_000);

const achumani = {
  id: "branch-achumani",
  name: "Achumani",
  address: "Av. García Lanza esq. calle 9, N.º 80, frente a Farmacorp",
  mapsUrl: "https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7?g_st=ic",
  whatsappNumbers: [{ phone: "+59169041516", label: null }],
};
const sopocachi = {
  id: "branch-sopocachi",
  name: "Sopocachi",
  address: "Calle Belisario Salinas 400",
  mapsUrl: null,
  whatsappNumbers: [{ phone: "+59170000002", label: "Recepción" }],
};

type Drawn = ReturnType<Awaited<ReturnType<typeof render>>["getByTestId"]>;

const drawnPaths = (instance: Drawn): unknown[] =>
  instance.children.flatMap((child) =>
    typeof child === "string" ? [] : [child.props.d, ...drawnPaths(child)],
  );

const openStudio = async (branches: unknown[], extraRoutes = {}) => {
  const screen = await openProfile(
    createClientRuntime(
      routeFetcher({
        ...readRoutes,
        "/api/v1/branches": () => jsonResponse(branches),
        ...extraRoutes,
      }),
    ),
  );
  await fireEvent.press(screen.getByRole("button", { name: /^El estudio/ }));
  await waitFor(() => expect(screen.getByText("Achumani")).toBeOnTheScreen());
  return screen;
};

afterEach(async () => {
  await cleanup();
  clearMobileQueryCache();
  jest.restoreAllMocks();
});

describe("El estudio (follow-up 332)", () => {
  // M2: one Branch reads as the studio, with the first-class guide.
  it("shows one Branch with its directions, WhatsApp and the first-class guide", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const screen = await openStudio([achumani]);

    expect(screen.getByText(achumani.address)).toBeOnTheScreen();
    expect(screen.getByText("Tu primera clase")).toBeOnTheScreen();
    for (const tip of [
      "Llega 5 a 10 minutos antes",
      "Trae medias antideslizantes",
      "Cuéntale a la instructora",
    ]) {
      expect(screen.getByText(tip)).toBeOnTheScreen();
    }
    expect(screen.queryByText("Sucursales")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Cómo llegar" }));
    expect(openURL).toHaveBeenCalledWith(achumani.mapsUrl);
    await fireEvent.press(screen.getByRole("button", { name: "Escríbenos por WhatsApp" }));
    expect(openURL).toHaveBeenCalledWith("https://wa.me/59169041516");
  });

  // M3: two or more Branches are a card each, under «Sucursales».
  it("lists several Branches as cards and leaves out what a Branch lacks", async () => {
    const screen = await openStudio([achumani, sopocachi]);

    expect(screen.getByText("Sucursales")).toBeOnTheScreen();
    expect(screen.queryByText("Tu primera clase")).toBeNull();
    const second = within(screen.getByTestId("branch-branch-sopocachi"));
    expect(second.queryByRole("button", { name: "Cómo llegar" })).toBeNull();
    expect(second.getByRole("button", { name: "WhatsApp" })).toBeOnTheScreen();
  });

  // 1-60: at 360 pt the words have 99.6 of the 103 they need, with 8 at each side.
  it("leaves «Cómo llegar» the room of one line on a phone of 360 points", async () => {
    const screen = await openStudio([achumani, sopocachi]);

    const first = within(screen.getByTestId("branch-branch-achumani"));
    expect(first.getByRole("button", { name: "Cómo llegar" })).toHaveStyle({
      paddingHorizontal: 4,
    });
  });

  // C29, 29T: the Branch's disc holds the map pin, also without directions.
  it("marks a Branch with the map pin", async () => {
    const screen = await openStudio([{ ...achumani, mapsUrl: null }]);

    expect(drawnPaths(screen.getByTestId("branch-disc"))).toContainEqual(
      expect.stringMatching(/^M12 21c4\.5-4\.7/),
    );
  });

  // M1: every rule in one place, from «El estudio» and from the welcome.
  it("opens Cómo funciona el estudio with the late-cancellation rule and no weekly limit", async () => {
    const screen = await openStudio([achumani]);

    await fireEvent.press(screen.getByRole("button", { name: /^Cómo funciona el estudio/ }));

    await waitFor(() =>
      expect(screen.getByText("Si cancelas después, se descuenta")).toBeOnTheScreen(),
    );
    expect(screen.getByText("Sin límite de clases por semana")).toBeOnTheScreen();
    expect(screen.queryByText(/gratis/i)).toBeNull();
    const titles = screen.getAllByRole("header").map((header) => header.props.children);
    expect(titles).toEqual(
      expect.arrayContaining(["Tus reservas", "Tu plan", "En el estudio", "Lo demás"]),
    );
  });
});

// Round 2 (C28, 28T): one short line per rule, none where the title says it.
describe("Cómo funciona el estudio, round 2", () => {
  const openRules = async (extraRoutes = {}) => {
    const screen = await openStudio([achumani], extraRoutes);
    await fireEvent.press(screen.getByRole("button", { name: /^Cómo funciona el estudio/ }));
    await waitFor(() =>
      expect(screen.getByText("Si cancelas después, se descuenta")).toBeOnTheScreen(),
    );
    return screen;
  };

  it("shows the short rule lines of the boards", async () => {
    const screen = await openRules();

    for (const line of [
      "La clase vuelve a tu plan.",
      "Tu lugar pasa a la lista de espera.",
      "Si hay lugar, te reservamos y te avisamos.",
      "Cada plan recomienda cuántas tomar.",
      "En planes de 90 días, hasta 15 días. Tu plan se alarga.",
      "Tolerancia: 10 min. Después se pierde.",
      "Avísale a la instructora.",
      "Reserva y cancela hasta 2 h 30 antes.",
    ]) {
      expect(screen.getByText(line)).toBeOnTheScreen();
    }
    for (const gone of [
      /No asististe/,
      /Son por tu seguridad/,
      /Igual puedes cancelar/,
      /3 horas/,
      /Una amiga por mes/,
    ]) {
      expect(screen.queryByText(gone)).toBeNull();
    }
    // A rule with nothing to add is its title alone.
    expect(screen.getByLabelText("Si faltas, la clase se descuenta")).toBeOnTheScreen();
    expect(screen.getByLabelText("Medias antideslizantes obligatorias")).toBeOnTheScreen();
  });

  // R22: the studio sets how many free classes she gives a month.
  it.each([
    [1, "Con un plan, regalas 1 clase gratis por mes."],
    [3, "Con un plan, regalas 3 clases gratis por mes."],
  ])("says how many free classes a month she gives (%i)", async (invitesPerHostPerMonth, line) => {
    const screen = await openRules({
      "/api/v1/studio-rules": () => jsonResponse({ ...studioRules, invitesPerHostPerMonth }),
    });

    expect(await screen.findByText(line)).toBeOnTheScreen();
  });

  it("names no number when the server sends none", async () => {
    const screen = await openRules();

    expect(screen.getByLabelText("Invita a una amiga")).toBeOnTheScreen();
    expect(screen.queryByText(/por mes/)).toBeNull();
  });

  // Follow-up 347 (rule 28): the one place that offers a longer pause for her health.
  it("opens WhatsApp with the message written when she needs more time", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const screen = await openRules();

    expect(screen.getByText("¿Necesitas más tiempo por salud?")).toBeOnTheScreen();
    const link = screen.getByRole("link", { name: /Escríbenos/ });
    expect(link).toHaveStyle({ minHeight: 44 });
    await fireEvent.press(link);
    expect(openURL).toHaveBeenCalledWith(
      `https://wa.me/59169041516?text=${encodeURIComponent(
        "Hola, soy Sofía Guzmán. Quiero consultar por una pausa más larga para mi plan.",
      )}`,
    );
  });

  it("opens El estudio to choose when the studio has several numbers", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    openURL.mockClear();
    const screen = await openStudio([achumani, sopocachi]);
    await fireEvent.press(screen.getByRole("button", { name: /^Cómo funciona el estudio/ }));
    await fireEvent.press(await screen.findByRole("link", { name: /Escríbenos/ }));

    await waitFor(() =>
      expect(screen.getByRole("header", { name: "El estudio" })).toBeOnTheScreen(),
    );
    expect(openURL).not.toHaveBeenCalled();
  });

  it("writes the studio's Cancellation Window in every rule about it", async () => {
    const screen = await openRules({
      "/api/v1/studio-rules": () =>
        jsonResponse({ ...studioRules, cancellationWindowMinutes: 180 }),
    });

    await waitFor(() => expect(screen.getByText("Cancela hasta 3 h antes")).toBeOnTheScreen());
    expect(screen.getByText("Reserva y cancela hasta 3 h antes.")).toBeOnTheScreen();
    expect(screen.queryByText(/2 h 30/)).toBeNull();
  });
});

describe("the welcome (follow-up 332, M0)", () => {
  const homeRoutes = (welcomeSeen: boolean, marked: jest.Mock) => ({
    ...readRoutes,
    "/api/v1/clients/current/home": () =>
      jsonResponse({ welcomeSeen, attendedThisWeek: 0, hasBooked: false, firstClass: null }),
    "POST /api/v1/clients/current/welcome": () => {
      marked();
      return new Response(null, { status: 204 });
    },
  });

  it("greets a new Client once and records it when she starts", async () => {
    const marked = jest.fn();
    const screen = await openProfile(createClientRuntime(routeFetcher(homeRoutes(false, marked))));

    await waitFor(() =>
      expect(screen.getByText("Bienvenida a Emma Pilates Studio")).toBeOnTheScreen(),
    );
    expect(screen.getByText("Hola, Sofía")).toBeOnTheScreen();
    expect(screen.getByText("Cancela hasta 2 h 30 antes")).toBeOnTheScreen();
    // Round 2 (C27): «Son obligatorias.» alone; the phone keeps the lead line.
    expect(screen.getByText("Son obligatorias.")).toBeOnTheScreen();
    expect(screen.getByText("Tres cosas para tu primera clase:")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Empezar" }));

    expect(screen.queryByText("Bienvenida a Emma Pilates Studio")).toBeNull();
    await waitFor(() => expect(marked).toHaveBeenCalledTimes(1));
  });

  it("opens Cómo funciona el estudio from the welcome", async () => {
    const marked = jest.fn();
    const screen = await openProfile(createClientRuntime(routeFetcher(homeRoutes(false, marked))));
    await waitFor(() =>
      expect(screen.getByText("Bienvenida a Emma Pilates Studio")).toBeOnTheScreen(),
    );

    await fireEvent.press(screen.getByRole("button", { name: "Ver cómo funciona el estudio" }));

    await waitFor(() =>
      expect(screen.getByText("Si cancelas después, se descuenta")).toBeOnTheScreen(),
    );
    await waitFor(() => expect(marked).toHaveBeenCalledTimes(1));
  });

  // Round 2 (27T): the tablet drops the lead line.
  it("leaves out the lead line on a tablet", async () => {
    mockTabletWindow();
    const screen = await render(
      <App runtime={createClientRuntime(routeFetcher(homeRoutes(false, jest.fn())))} />,
    );

    await waitFor(
      () => expect(screen.getByText("Bienvenida a Emma Pilates Studio")).toBeOnTheScreen(),
      { timeout: 10_000 },
    );
    expect(screen.queryByText("Tres cosas para tu primera clase:")).toBeNull();
    expect(screen.getByText("Son obligatorias.")).toBeOnTheScreen();
  });

  it("writes the studio's Cancellation Window in its tip", async () => {
    const screen = await openProfile(
      createClientRuntime(
        routeFetcher({
          ...homeRoutes(false, jest.fn()),
          "/api/v1/studio-rules": () =>
            jsonResponse({ ...studioRules, cancellationWindowMinutes: 180 }),
        }),
      ),
    );

    await waitFor(() => expect(screen.getByText("Cancela hasta 3 h antes")).toBeOnTheScreen());
  });

  it("stays away once seen", async () => {
    const screen = await openProfile(
      createClientRuntime(routeFetcher(homeRoutes(true, jest.fn()))),
    );

    expect(screen.queryByText("Bienvenida a Emma Pilates Studio")).toBeNull();
  });
});

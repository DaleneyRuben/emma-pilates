import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, illustrations } from "@pilates/mobile-core";
import { Dimensions, Share, StyleSheet } from "react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const profile = {
  id: "client-1",
  name: "Lucía Fernández",
  email: "lucia@example.com",
  phone: null,
  referralCode: "LUCIA",
};

/** One free class a month, not given yet: the studio's rule from 1.7.0. */
const freshMonth = { monthlyFreeClassesGiven: 0, monthlyInviteLimit: 1, monthlyInvitesLeft: 1 };

const routes = (referrals: unknown[], codeActive = true, more: object = freshMonth) => ({
  "/api/v1/clients/current": () => jsonResponse(profile),
  "/api/v1/clients/current/subscription": () =>
    jsonResponse({ status: "none", subscription: null }),
  "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
  "/api/v1/clients/current/credit": () =>
    jsonResponse({ availableCentavos: 0, reservedCentavos: 0, activity: [] }),
  "/api/v1/clients/current/referrals": () =>
    jsonResponse({ referralCode: "LUCIA", codeActive, referrals, ...more }),
  "/api/v1/referral-codes/current": () =>
    jsonResponse({ referralCode: "LUCIA", editableFrom: null }),
});

async function openInvita(fetcher: ReturnType<typeof routeFetcher>) {
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(
    () => {
      expect(screen.getByRole("tab", { name: /Perfil/ })).toBeOnTheScreen();
    },
    { timeout: 10_000 },
  );
  await fireEvent.press(screen.getByRole("tab", { name: /Perfil/ }));
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Invita a una amiga" })).toBeOnTheScreen();
  });
  expect(screen.queryByText("Mi crédito")).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Invita a una amiga" }));
  return screen;
}

const friend = (name: string, invitationStatus: string, more: object = {}) => ({
  referredClientId: name,
  referredName: name,
  state: "pending",
  invitationStatus,
  freeClass: true,
  inviteReward: "none",
  createdAt: "2026-09-10T15:00:00.000Z",
  awardedAt: null,
  awardCentavos: null,
  ...more,
});

const hidden = { includeHiddenElements: true };

const mockWindow = (window: { fontScale?: number; height: number; width: number }) =>
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, scale: 2, ...window });

/** A tablet's tab bar answers to its test ID. */
async function openInvitaOnTablet(fetcher: ReturnType<typeof routeFetcher>) {
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(() => expect(screen.getByTestId("tab-profile", hidden)).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  await fireEvent.press(screen.getByTestId("tab-profile", hidden));
  await fireEvent.press(await screen.findByRole("button", { name: "Invita a una amiga" }));
  return screen;
}

describe("Invita a una amiga (BKM-014, follow-up 356)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("says what she wins, shows her code and shares it with the link", async () => {
    const share = jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" } as never);
    const screen = await openInvita(routeFetcher(routes([])));

    expect(await screen.findByText("LUCIA")).toHaveProp("selectable", true);
    const title = screen.getByRole("header", { name: "Gana una clase por cada amiga" });
    expect(title).toHaveStyle({ fontFamily: "Oranienbaum_400Regular", fontSize: 44 });
    expect(screen.getByText("Cuando compre su primer plan.")).toBeOnTheScreen();
    expect(screen.getByTestId("invite-figure", hidden)).toHaveProp("source", illustrations.giftBox);
    // Over the app's own ground, its blob but no branch (follow-up 373).
    let page = screen.getByTestId("invite-figure", hidden).parent;
    while (page !== null && page.type !== "RNSScreenContentWrapper") page = page.parent;
    expect(within(page!).getByTestId("ground-top-blob", hidden)).toBeOnTheScreen();
    expect(within(page!).queryByTestId("ground-decoration-rama", hidden)).toBeNull();
    // The header stands where the layout puts it, and does not stretch to the edges itself.
    const header = within(screen.getByTestId("invite-header")).getByTestId("screen-header");
    expect(within(header).getByRole("button", { name: "Volver a Perfil" })).toBeOnTheScreen();
    expect(header).not.toHaveStyle({ paddingTop: 16 });
    for (const gone of ["Invita a una amiga", "Cómo funciona", /amiga por mes/, /crédito/i, /Bs/]) {
      expect(screen.queryByText(gone)).toBeNull();
    }

    await fireEvent.press(screen.getByRole("button", { name: "Compartir tu código" }));
    // Walkthrough n.º 13 (C16g): the system's own share sheet, with the link.
    // R22: no promise of a class, her month's may be gone.
    expect(share).toHaveBeenCalledWith({
      message:
        "Únete a Emma Pilates Studio con mi código LUCIA. https://links.emmapilatesstudio.com/client/invite/LUCIA",
    });
  });

  // Owner, 2026-12-26: one white layer with no box inside, down to the screen's foot.
  it("sets the code beside «Editar» on one white layer", async () => {
    mockWindow({ height: 844, width: 390 });
    const screen = await openInvita(routeFetcher(routes([])));

    const layer = await screen.findByTestId("invite-layer");
    expect(layer).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
      flexGrow: 1,
    });
    const { marginBottom, paddingBottom } = StyleSheet.flatten(layer.props.style);
    expect(paddingBottom).toBeGreaterThan(90);
    expect(marginBottom).toBe(-paddingBottom);
    // The fade under the tab bar is the layer's white.
    expect(
      StyleSheet.flatten(screen.getByTestId("floating-tab-bar-fade").props.style),
    ).toHaveProperty("experimental_backgroundImage", expect.stringContaining("#FFFDFA"));

    const code = await screen.findByTestId("referral-code-card");
    expect(code).toHaveStyle({ flexDirection: "row" });
    expect(StyleSheet.flatten(code.props.style)).not.toHaveProperty("borderWidth");
    expect(within(code).getByText("Tu código")).toBeOnTheScreen();
    expect(within(code).getByText("LUCIA")).toHaveStyle({
      color: "#6A4643",
      fontFamily: "Oranienbaum_400Regular",
      fontSize: 34,
    });
    expect(await within(code).findByRole("button", { name: "Editar código" })).toHaveStyle({
      minHeight: 44,
    });
    expect(screen.queryByText("Copiar")).toBeNull();
    expect(screen.getByRole("button", { name: "Compartir tu código" })).toHaveStyle({
      backgroundColor: "#93615D",
      minHeight: 56,
    });
  });

  it("keeps a long code on one line beside «Editar», in the smaller size", async () => {
    mockWindow({ height: 844, width: 390 });
    const referralCode = "GILIAN-PILATES-LAPAZ";
    const screen = await openInvita(
      routeFetcher(routes([], true, { ...freshMonth, referralCode })),
    );

    expect(await screen.findByText(referralCode)).toHaveStyle({ fontSize: 20 });
    expect(screen.getByText(referralCode)).toHaveProp("numberOfLines", 1);
    expect(screen.getByTestId("referral-code-card")).toHaveStyle({ flexDirection: "row" });
  });

  it("says under the code when a code just changed can change again", async () => {
    const editableFrom = new Date(Date.now() + 20 * 86_400_000).toISOString();
    const screen = await openInvita(
      routeFetcher({
        ...routes([]),
        "/api/v1/referral-codes/current": () =>
          jsonResponse({ referralCode: "LUCIA", editableFrom }),
      }),
    );

    const line = await screen.findByText(/^Podrás cambiarlo de nuevo el /);
    expect(line).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Editar código" })).toBeNull();
  });

  // R22, as the API counts it.
  it("says that the month's free class is given, and nothing before", async () => {
    const screen = await openInvita(
      routeFetcher(
        routes([], true, {
          monthlyFreeClassesGiven: 1,
          monthlyInviteLimit: 1,
          monthlyInvitesLeft: 0,
        }),
      ),
    );

    expect(
      await screen.findByLabelText("Ya regalaste tu clase gratis. El próximo mes tienes otra."),
    ).toBe(screen.getByTestId("invite-month"));
  });

  it("does not say that a friend still gets a free class", async () => {
    const screen = await openInvita(routeFetcher(routes([])));

    expect(await screen.findByRole("button", { name: "Compartir tu código" })).toBeOnTheScreen();
    expect(screen.queryByTestId("invite-month")).toBeNull();
    expect(screen.queryByText(/gratis/)).toBeNull();
  });

  it("works with an API that sends no month, and names no number", async () => {
    const screen = await openInvita(routeFetcher(routes([], true, {})));

    expect(await screen.findByRole("button", { name: "Compartir tu código" })).toBeOnTheScreen();
    expect(screen.queryByTestId("invite-month")).toBeNull();
    expect(screen.queryByText(/gratis/)).toBeNull();
  });

  // Walkthrough n.º 22 (C16h): without a paid Plan in force the code gives no
  // class yet, so the card asks for a Plan instead of sharing.
  it("asks a host without a paid Plan to buy one instead of sharing", async () => {
    const screen = await openInvita(routeFetcher(routes([], false, {})));

    const card = within(await screen.findByTestId("referral-code-card"));
    expect(card.getByText("Se activa cuando compres un plan.")).toBeOnTheScreen();
    expect(card.getByText("LUCIA")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Comprar un plan" })).toHaveStyle({
      backgroundColor: "#93615D",
    });
    expect(screen.queryByText(/gratis/)).toBeNull();
    for (const name of ["Compartir tu código", "Editar código"]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
    expect(screen.queryByTestId("invitees-row")).toBeNull();
  });

  it("opens «Tus invitadas» with each friend's status and what the host won", async () => {
    const screen = await openInvita(
      routeFetcher(
        routes([
          friend("Sofía G.", "bought", { inviteReward: "granted" }),
          // R22: she bought, and the API says no class was won; nothing is deduced.
          friend("Ana T.", "bought"),
          friend("Carla M.", "class_booked"),
          friend("Paola V.", "registered", { freeClass: false }),
        ]),
      ),
    );

    const row = await screen.findByRole("button", { name: "Tus invitadas, 4" });
    expect(row).toHaveStyle({ minHeight: 52 });
    expect(StyleSheet.flatten(row.props.style)).not.toHaveProperty("borderWidth");
    await fireEvent.press(row);

    expect(await screen.findByRole("header", { name: "Tus invitadas" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Volver a Invita a una amiga" })).toBeOnTheScreen();
    expect(screen.getAllByText("Compró su plan")).toHaveLength(2);
    expect(screen.getAllByText("Ganaste 1 clase")).toHaveLength(1);
    expect(screen.getByText("Clase reservada")).toBeOnTheScreen();
    expect(screen.getByText("Registrada")).toBeOnTheScreen();
    // Owner, 24 Dec: a friend with no free class reads like the others.
    expect(screen.queryByText(/No recibió/)).toBeNull();
  });

  it("opens an empty list from a row with no number", async () => {
    const screen = await openInvita(routeFetcher(routes([])));

    await fireEvent.press(await screen.findByRole("button", { name: "Tus invitadas" }));
    expect(await screen.findByText("Aún no invitaste a nadie.")).toBeOnTheScreen();
    // Device round 5-16: a bundled drawing keeps its own height over an
    // aspectRatio, so the frame has the size and the drawing fills it.
    expect(screen.getByTestId("referrals-empty-frame")).toHaveStyle({
      height: (283 * 244) / 340,
      width: 283,
    });
    expect(
      screen.getByTestId("referrals-empty-figure", { includeHiddenElements: true }),
    ).toHaveStyle({ height: "100%", width: "100%" });
  });

  it("fits a 320 pt phone and large type", async () => {
    mockWindow({ fontScale: 1.5, height: 568, width: 320 });
    const screen = await openInvita(routeFetcher(routes([])));

    expect(await screen.findByText("LUCIA")).toHaveStyle({ fontSize: 34 });
    expect(screen.getByTestId("referral-code-card")).toHaveStyle({ flexDirection: "column" });
    expect(screen.getByTestId("invite-column")).toHaveStyle({ paddingHorizontal: 16 });
    const title = screen.getByRole("header", { name: "Gana una clase por cada amiga" });
    expect(title).toHaveStyle({ fontSize: 34 });
    expect(title).toHaveProp("maxFontSizeMultiplier", 1.2);
  });

  it.each([
    ["upright", { height: 1194, width: 834 }, 64],
    ["on its side", { height: 834, width: 1194 }, 64],
  ])("keeps the code in a 460 pt column on a tablet, %s", async (_name, window, fontSize) => {
    mockWindow(window);
    const screen = await openInvitaOnTablet(routeFetcher(routes([])));

    expect(await screen.findByText("LUCIA")).toBeOnTheScreen();
    expect(screen.getByTestId("invite-column")).toHaveStyle({ alignSelf: "center", width: 460 });
    expect(screen.getByRole("header", { name: "Gana una clase por cada amiga" })).toHaveStyle({
      fontSize,
    });
    expect(screen.getByTestId("invite-layer")).toHaveStyle({ borderTopLeftRadius: 40 });
    expect(screen.getByTestId("invite-figure", hidden)).toHaveProp("source", illustrations.giftBox);
    await fireEvent.press(screen.getByRole("button", { name: "Tus invitadas" }));
    expect(await screen.findByTestId("invitees-column")).toHaveStyle({ maxWidth: 640 });
    expect(screen.getByRole("header", { name: "Tus invitadas" })).toHaveStyle({ fontSize: 34 });
    expect(await screen.findByTestId("referrals-empty-frame")).toHaveStyle({
      height: (377 * 244) / 340,
      width: 377,
    });
    expect(await screen.findByTestId("referrals-empty-figure", hidden)).toHaveProp(
      "source",
      illustrations.giftBox,
    );
  });

  it("keeps the title when the code cannot load", async () => {
    const screen = await openInvita(
      routeFetcher({
        ...routes([]),
        "/api/v1/clients/current/referrals": () => jsonResponse({ code: "unexpected" }, 500),
      }),
    );

    expect(
      await screen.findByText("No pudimos cargar tus invitaciones.", {}, { timeout: 10_000 }),
    ).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Gana una clase por cada amiga" })).toBeOnTheScreen();
    expect(screen.getByTestId("invite-figure", hidden)).toHaveProp("source", illustrations.giftBox);
  });
});

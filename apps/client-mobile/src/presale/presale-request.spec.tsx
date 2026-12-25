import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { Platform } from "react-native";
import { clearMobileQueryCache, createMemoryPushPlatform } from "@pilates/mobile-core";

import App from "../../App";
import { resetPhonePrompt } from "../home/phone-prompt";
import { createClientRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";

jest.setTimeout(30_000);

const withPhone = {
  id: "client-1",
  name: "Gilian Torres",
  email: "gilian@example.com",
  phone: "+59170000021",
  referralCode: "REF-GILIAN",
};

const home = (presaleInterestRequested: boolean) => ({
  welcomeSeen: true,
  attendedThisWeek: 0,
  hasBooked: false,
  firstClass: null,
  presaleInterestRequested,
});

async function openHome({
  asked = false,
  permission = "undetermined",
  profile = withPhone,
}: {
  asked?: boolean;
  permission?: "undetermined" | "granted" | "denied";
  profile?: typeof withPhone | (Omit<typeof withPhone, "phone"> & { phone: null });
} = {}) {
  const calls: string[] = [];
  const { platform } = createMemoryPushPlatform(permission);
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () => jsonResponse(profile),
    // The server keeps her request, so a refetch still says she asked.
    "/api/v1/clients/current/home": () => jsonResponse(home(asked || calls.length > 0)),
    "POST /api/v1/clients/current/presale-interest": () => {
      calls.push("presale-interest");
      return new Response(null, { status: 204 });
    },
    "/api/v1/clients/current/subscription": () =>
      jsonResponse({ status: "none", subscription: null }),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/studio-rules": () => jsonResponse({ ...studioRules, plansFromPriceCentavos: null }),
    "/api/v1/plans": () => jsonResponse([]),
  });
  const screen = await render(
    <App runtime={createClientRuntime(fetcher, { pushPlatform: platform })} />,
  );
  await waitFor(() => expect(screen.getByText("Hola, Gilian")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  return { screen, calls };
}

const ask = "Avísame cuando empiece la preventa";
const offerTitle = "Te avisamos cuando empiece la preventa";

// Follow-up 338b § 2 (C08m–C08m4, C02m2): «Avísame» saves her request at
// once; the mobile sheet and the notifications offer follow only when needed,
// and the button is gone for her from then on.
describe("«Avísame cuando empiece la preventa»", () => {
  beforeEach(() => {
    resetPhonePrompt();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  it("saves her request on Inicio, offers notifications and shows «Te avisaremos»", async () => {
    const { screen, calls } = await openHome();

    await fireEvent.press(await screen.findByRole("button", { name: ask }));

    expect(await screen.findByText(offerTitle)).toBeOnTheScreen();
    expect(calls).toEqual(["presale-interest"]);
    expect(screen.queryByText("Agrega tu celular")).toBeNull();
    // «Cerrar» would snooze the offer for 30 days, across these tests too.
    await fireEvent.press(screen.getByRole("button", { name: "Activar notificaciones" }));

    await waitFor(() => expect(screen.queryByRole("button", { name: ask })).toBeNull());
    expect(screen.getByText("Te avisaremos cuando empiece la preventa.")).toBeOnTheScreen();
  });

  it("asks for her mobile first when she has none, keeping the request if she closes it", async () => {
    const { screen, calls } = await openHome({ profile: { ...withPhone, phone: null } });
    // Inicio's own mobile prompt opens on its own; she puts it off.
    await fireEvent.press(await screen.findByRole("button", { name: "Cerrar" }));
    await fireEvent.press(screen.getByRole("button", { name: "Ver lo que viene" }));

    await fireEvent.press(await screen.findByRole("button", { name: ask }));

    expect(await screen.findByText("Agrega tu celular")).toBeOnTheScreen();
    expect(calls).toEqual(["presale-interest"]);
    expect(screen.queryByText(offerTitle)).toBeNull();
    // Review of PR #458: iOS shows one modal at a time, so the offer waits
    // until the mobile sheet has slid away. Jest's Modal unmounts when it
    // hides, so the spec says «dismissed» as iOS would, after the close.
    const [sheet] = screen.getAllByTestId("phone-prompt-sheet-modal");
    const dismissed = sheet?.props.onDismiss as () => void;
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));

    expect(screen.queryByText(offerTitle)).toBeNull();
    await act(() => dismissed());
    expect(await screen.findByText(offerTitle)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Activar notificaciones" }));
    expect(await screen.findByText("Te avisaremos cuando empiece la preventa.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: ask })).toBeNull();
  });

  it("offers notifications as soon as the mobile sheet hides on Android", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const { screen } = await openHome({ profile: { ...withPhone, phone: null } });
    await fireEvent.press(await screen.findByRole("button", { name: "Cerrar" }));
    await fireEvent.press(screen.getByRole("button", { name: "Ver lo que viene" }));
    await fireEvent.press(await screen.findByRole("button", { name: ask }));
    expect(await screen.findByText("Agrega tu celular")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));

    expect(await screen.findByText(offerTitle)).toBeOnTheScreen();
  });

  it("skips the offer once she already answered the system's prompt", async () => {
    const { screen, calls } = await openHome({ permission: "granted" });

    await fireEvent.press(await screen.findByRole("button", { name: ask }));

    await waitFor(() =>
      expect(screen.getByText("Te avisaremos cuando empiece la preventa.")).toBeOnTheScreen(),
    );
    expect(calls).toEqual(["presale-interest"]);
    expect(screen.queryByText(offerTitle)).toBeNull();
  });

  it("shows «Te avisaremos» without the button once she has asked", async () => {
    const { screen } = await openHome({ asked: true });

    expect(await screen.findByText("Te avisaremos cuando empiece la preventa.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: ask })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Ver lo que viene" }));
    expect(await screen.findByText("Te avisaremos cuando empiece la preventa.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: ask })).toBeNull();
  });
});

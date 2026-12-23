import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { Linking } from "react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { readRoutes } from "../profile/profile-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const reviewUrl = "https://g.page/r/CdEfGh123/review";
const centro = {
  id: "0d2f3a52-6c8e-4a55-9d0e-0a1b2c3d4e5f",
  name: "Centro",
  address: "Calle Ayacucho 245",
  mapsUrl: null,
  reviewUrl,
  whatsappNumbers: [],
};
const norte = { ...centro, id: "branch-norte", reviewUrl: "https://g.page/r/norte/review" };

const openInbox = async (branches: unknown[]) => {
  const screen = await render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          ...readRoutes,
          "/api/v1/branches": () => jsonResponse(branches),
          "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 1 }),
          "/api/v1/notifications?limit=50": () =>
            jsonResponse({
              items: [
                {
                  id: "n1",
                  category: "reminder",
                  type: "google_review",
                  title: "Tu primer mes",
                  message: "Si quieres, cuenta en Google cómo te fue.",
                  destinationType: "branch",
                  destinationId: centro.id,
                  createdAt: new Date(Date.now() - 60_000).toISOString(),
                  readAt: null,
                },
              ],
              hasMore: false,
              nextCursor: null,
            }),
        }),
      )}
    />,
  );
  await waitFor(
    () => expect(screen.getByRole("button", { name: /^Notificaciones/ })).toBeOnTheScreen(),
    { timeout: 10_000 },
  );
  await fireEvent.press(screen.getByRole("button", { name: /^Notificaciones/ }));
  await waitFor(() =>
    expect(screen.getByText("Si quieres, cuenta en Google cómo te fue.")).toBeOnTheScreen(),
  );
  return screen;
};

const label = "Dejar una reseña en Google";

// Idea 16 (owner, 2026-12-23): «Tu primer mes» opens the studio's Google page.
describe("the notice that asks for a Google review", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("opens the link of the branch it names, under a star", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const screen = await openInbox([norte, centro]);
    await waitFor(() => expect(screen.getByRole("button", { name: label })).toBeOnTheScreen());
    expect(
      screen.getByTestId("notification-glyph-star", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: label }));
    expect(openURL).toHaveBeenCalledTimes(1);
    expect(openURL).toHaveBeenCalledWith(reviewUrl);
  });

  it.each([
    ["the link was removed since", { ...centro, reviewUrl: null }],
    ["the server does not send one", { ...centro, reviewUrl: undefined }],
    ["the branch is gone", norte],
  ])("has no button when %s", async (_case, branch) => {
    const screen = await openInbox([branch]);
    await fireEvent.press(screen.getByText("Tu primer mes"));
    expect(screen.queryByRole("button", { name: label })).toBeNull();
  });
});

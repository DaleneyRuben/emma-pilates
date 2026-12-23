import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const trainer = {
  id: "staff-1",
  name: "Emma Vargas",
  email: "emma.vargas@example.com",
  phone: null,
  role: "trainer",
  branches: [{ id: "branch-1", name: "Centro" }],
};

// REL-012: «Envíanos tu opinión» (follow-up 293) on S23.
describe("Staff «Envíanos tu opinión»", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("sends a comment from Perfil with the device details", async () => {
    const fetcher = routeFetcher({
      "/api/v1/trainer/sessions": () => jsonResponse([]),
      "/api/v1/staff-members/current": () => jsonResponse(trainer),
      "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
      "POST /api/v1/feedback": () =>
        jsonResponse({ id: "feedback-1", createdAt: "2026-10-23T15:00:00.000Z" }, 201),
    });
    const screen = await render(<App runtime={createStaffRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByTestId("tab-profile")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByTestId("tab-profile"));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Envíanos tu opinión" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Envíanos tu opinión" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Comentario")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Sugerencia" }));
    await fireEvent.changeText(
      screen.getByLabelText("Comentario"),
      "Sería útil ver la lista de la clase siguiente.",
    );
    await fireEvent.press(screen.getByRole("button", { name: "Enviar comentario" }));

    await waitFor(() => {
      expect(screen.getByText("¡Gracias por tu comentario!")).toBeOnTheScreen();
    });
    // Board E-F12: the thanks around its button, with no lines (344u), the check on a
    // 64 pt rosa 100 disc.
    expect(screen.getByTestId("feedback-thanks")).toHaveStyle({
      backgroundColor: "transparent",
      borderColor: "#DABDB8",
      borderBottomWidth: 0,
      borderTopWidth: 0,
      paddingHorizontal: 0,
    });
    expect(screen.getByTestId("state-screen-disc", { includeHiddenElements: true })).toHaveStyle({
      backgroundColor: "#EFE1DD",
      width: 64,
    });
    const call = fetcher.mock.calls.find(([path]) => path === "/api/v1/feedback");
    const body = JSON.parse(String((call?.[1] as RequestInit).body)) as Record<string, string>;
    expect(body).toMatchObject({
      type: "suggestion",
      text: "Sería útil ver la lista de la clase siguiente.",
      platform: expect.stringMatching(/^(android|ios)$/) as string,
    });
    expect(body.appVersion).toEqual(expect.any(String));
    expect(body.appBuild).toEqual(expect.any(String));
    expect(body.osVersion).toEqual(expect.any(String));
  });
});

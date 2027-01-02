import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const administrator = {
  id: "staff-1",
  name: "Paola Mendoza",
  email: "paola.mendoza@example.com",
  phone: null,
  role: "administrator",
  branches: [],
};
const trainerProfile = {
  id: "staff-2",
  name: "Diego Rojas",
  email: "diego.rojas@example.com",
  phone: null,
  role: "trainer",
  // FIX-081 (finding 118): his Role reads «Instructor».
  gender: "male",
  branches: [{ id: "branch-1", name: "Equipetrol" }],
};
const member = (
  id: string,
  name: string,
  role: string,
  branchIds: string[],
  gender = "female",
) => ({
  id,
  accountId: `${id}-account`,
  name,
  email: `${id}@example.com`,
  phone: null,
  role,
  gender,
  branchIds,
  status: "active",
  activationExpiresAt: null,
});
const staffPage = {
  items: [
    member("staff-2", "Diego Rojas", "trainer", ["branch-1"], "male"),
    member("staff-3", "Emma Vargas", "trainer", ["branch-1", "branch-2"]),
    member("staff-4", "Julia Zapata", "assistant", ["branch-1"]),
    member("staff-5", "Daniela Arce", "nutritionist", ["branch-2"]),
    member("staff-1", "Paola Mendoza", "administrator", []),
  ],
  page: 1,
  pageSize: 100,
  totalItems: 5,
};
const branches = [
  { id: "branch-1", name: "Equipetrol", address: "" },
  { id: "branch-2", name: "Centro", address: "" },
];

function impersonationOf(expiresAt: Date) {
  return {
    id: "impersonation-1",
    staffMemberId: "staff-2",
    staffMemberName: "Diego Rojas",
    role: "trainer" as const,
    gender: "male" as const,
    expiresAt: expiresAt.toISOString(),
  };
}

function routes(current: () => unknown, calls: { method: string; path: string; body?: unknown }[]) {
  return {
    "/api/v1/staff-members/current": () => jsonResponse(current()),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/notifications": () => jsonResponse({ items: [], hasMore: false, nextCursor: null }),
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    "/api/v1/administrator/staff-members": () => jsonResponse(staffPage),
    "/api/v1/branches": () => jsonResponse(branches),
    "/api/v1/trainer/sessions": () => jsonResponse([]),
    "POST /api/v1/impersonations": (init?: RequestInit) => {
      calls.push({
        method: "POST",
        path: "/api/v1/impersonations",
        body: JSON.parse(String(init?.body)),
      });
      return jsonResponse(impersonationOf(new Date(Date.now() + 28 * 60_000 + 5_000)), 201);
    },
    "DELETE /api/v1/impersonations/current": () => {
      calls.push({ method: "DELETE", path: "/api/v1/impersonations/current" });
      return new Response(null, { status: 204 });
    },
  };
}

describe("Administrator impersonation in the Staff app (FUT-001)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("sees the app as a Trainer from Perfil, under the banner, and leaves through «Salir»", async () => {
    const calls: { method: string; path: string; body?: unknown }[] = [];
    let profile: unknown = administrator;
    const runtime = createStaffRuntime(routeFetcher(routes(() => profile, calls)), "administrator");
    const acting = { accountId: "trainer-account", role: "trainer" as const };
    runtime.sessionManager.refresh = jest
      .fn()
      .mockResolvedValueOnce({
        ...acting,
        impersonation: impersonationOf(new Date(Date.now() + 28 * 60_000 + 5_000)),
      })
      .mockResolvedValueOnce({ accountId: "account-1", role: "administrator" });
    const screen = await render(<App runtime={runtime} />);

    await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
      timeout: 10_000,
    });
    await fireEvent.press(screen.getByTestId("tab-profile"));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Ver la app como…" })).toBeOnTheScreen(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Ver la app como…" }));
    await waitFor(() => expect(screen.getByText("Diego Rojas")).toBeOnTheScreen());
    // v2 S24: one list of the team, each with her role and Branches.
    expect(screen.getByText("El equipo")).toHaveStyle({ fontSize: 20 });
    expect(screen.getByText("Instructora · Equipetrol, Centro")).toBeOnTheScreen();
    expect(screen.getByText("Instructor · Equipetrol")).toBeOnTheScreen();
    expect(screen.queryByText("Paola Mendoza")).not.toBeOnTheScreen();
    // E-D23: the list keeps the screen's side margins, in line with the title.
    let content = screen.getByTestId("view-as-staff-2").parent;
    while (content && content.props.contentContainerStyle === undefined) content = content.parent;
    expect(StyleSheet.flatten(content?.props.contentContainerStyle)).toMatchObject({
      maxWidth: 592,
      paddingHorizontal: 16,
    });
    // Redesign round 2 (E-D23): no intro and no footnote, the list alone.
    expect(screen.queryByText("Nunca aparece otra persona de administración.")).toBeNull();
    expect(screen.queryByText(/^Verás sus clases y su agenda/)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Diego Rojas" }));
    // UX-002: the design's sheet (S24), not a native alert.
    const sheet = within(screen.getByTestId("view-as-sheet"));
    expect(sheet.getByText("¿Ver la app como Diego Rojas?")).toBeOnTheScreen();
    // Audit SD-07 (E-D24): the facts on 36 pt rosa 100 discs, in cuerpo, no card.
    expect(sheet.getByText("Durante 30 minutos verás sus clases")).toHaveStyle({ fontSize: 16 });
    expect(sheet.getAllByTestId("sheet-fact-disc")[0]).toHaveStyle({
      backgroundColor: "#EFE1DD",
      height: 36,
    });
    // E-D24: two facts, each on its disc; no «Sales cuando quieras…».
    expect(sheet.getAllByTestId("sheet-fact-disc")).toHaveLength(2);
    expect(
      sheet.getByText("Sus datos privados no se ven y lo que hagas queda a tu nombre."),
    ).toBeOnTheScreen();
    expect(sheet.queryByText("Lo que hagas queda registrado a tu nombre")).toBeNull();
    expect(sheet.queryByText("Sales cuando quieras desde la franja de arriba.")).toBeNull();
    expect(sheet.getByRole("button", { name: "Sí, ver como Diego" })).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByTestId("view-as-sheet")).toBeNull();
    expect(calls).toEqual([]);

    await fireEvent.press(screen.getByRole("button", { name: "Diego Rojas" }));
    profile = trainerProfile;
    await fireEvent.press(screen.getByTestId("view-as-confirm"));

    await waitFor(() => expect(screen.getByText("Viendo como Diego Rojas")).toBeOnTheScreen());
    expect(calls).toEqual([
      { method: "POST", path: "/api/v1/impersonations", body: { staffMemberId: "staff-2" } },
    ]);
    expect(screen.getByText("Instructor · Quedan 29 min")).toBeOnTheScreen();
    expect(screen.getByLabelText("Mi agenda")).toBeOnTheScreen();
    expect(screen.queryByRole("header", { name: "Inicio" })).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Salir de ver como Diego Rojas" }));
    profile = administrator;
    await waitFor(() => expect(screen.getByRole("header", { name: "Inicio" })).toBeOnTheScreen());
    expect(calls[1]).toEqual({ method: "DELETE", path: "/api/v1/impersonations/current" });
    expect(screen.getByText("Dejaste de ver la app como Diego Rojas.")).toBeOnTheScreen();
    expect(screen.queryByText("Viendo como Diego Rojas")).not.toBeOnTheScreen();
  });

  it("draws a failed start as the ruled kit aviso with red words (E-D23b)", async () => {
    const calls: { method: string; path: string; body?: unknown }[] = [];
    const runtime = createStaffRuntime(
      routeFetcher({
        ...routes(() => administrator, calls),
        "POST /api/v1/impersonations": () => jsonResponse({ code: "boom", status: 500 }, 500),
      }),
      "administrator",
    );
    runtime.sessionManager.refresh = jest
      .fn()
      .mockResolvedValue({ accountId: "account-1", role: "administrator" });
    const screen = await render(<App runtime={runtime} />);
    await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
      timeout: 10_000,
    });
    await fireEvent.press(screen.getByTestId("tab-profile"));
    await fireEvent.press(await screen.findByRole("button", { name: "Ver la app como…" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Diego Rojas" }));
    await fireEvent.press(screen.getByTestId("view-as-confirm"));

    expect(
      await screen.findByText(
        "No pudimos empezar a ver la app como esa persona. Inténtalo de nuevo.",
      ),
    ).toHaveStyle({ color: "#A04640", fontSize: 16 });
  });

  it("returns to her home on its own when the 30 minutes run out", async () => {
    const calls: { method: string; path: string }[] = [];
    const runtime = createStaffRuntime(
      routeFetcher(routes(() => trainerProfile, calls)),
      "trainer",
    );
    runtime.sessionManager.restore = jest.fn().mockResolvedValue({
      accountId: "trainer-account",
      role: "trainer",
      impersonation: impersonationOf(new Date(Date.now() + 1_500)),
    });
    runtime.sessionManager.refresh = jest
      .fn()
      .mockResolvedValue({ accountId: "account-1", role: "administrator" });
    const screen = await render(<App runtime={runtime} />);

    await waitFor(() => expect(screen.getByText("Viendo como Diego Rojas")).toBeOnTheScreen());
    // Audit 2-117: the last minute reads as one, never as none.
    expect(screen.getByText("Instructor · Queda 1 min")).toBeOnTheScreen();

    await waitFor(() => expect(screen.getByRole("header", { name: "Inicio" })).toBeOnTheScreen(), {
      timeout: 8_000,
    });
    expect(
      screen.getByText("Terminó el tiempo para ver la app como Diego Rojas."),
    ).toBeOnTheScreen();
    expect(calls).toEqual([]);
  });

  // Walkthrough finding 115 (FIX-080): her photo, password, comments, and
  // session stay hers (ADR-0100), so Perfil does not offer them, and the row
  // in place of «Cerrar sesión» ends the viewing as the banner's «Salir» does.
  it("keeps Perfil's account actions hers and leaves from Perfil", async () => {
    const calls: { method: string; path: string }[] = [];
    const runtime = createStaffRuntime(
      routeFetcher(routes(() => trainerProfile, calls)),
      "trainer",
    );
    runtime.sessionManager.restore = jest.fn().mockResolvedValue({
      accountId: "trainer-account",
      role: "trainer",
      impersonation: impersonationOf(new Date(Date.now() + 28 * 60_000 + 5_000)),
    });
    runtime.sessionManager.refresh = jest
      .fn()
      .mockResolvedValue({ accountId: "account-1", role: "administrator" });
    const screen = await render(<App runtime={runtime} />);

    await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
      timeout: 10_000,
    });
    await fireEvent.press(screen.getByTestId("tab-profile"));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Dejar de ver como Diego" })).toBeOnTheScreen(),
    );

    // E-D26: no line about what stays hers.
    expect(screen.queryByText(/Mientras ves la app como Diego/)).toBeNull();
    for (const action of ["Cambiar foto", "Cambiar contraseña", "Envíanos tu opinión"]) {
      expect(screen.queryByRole("button", { name: action })).not.toBeOnTheScreen();
    }
    expect(screen.queryByText("Cerrar sesión")).not.toBeOnTheScreen();
    // Follow-up 293 (E-D26): «Ajustes» keeps Notificaciones and the way out,
    // «Ayuda» is hidden (one row would be left), and the footer stays.
    const settings = within(screen.getByTestId("profile-group-settings"))
      .getAllByRole("button")
      .map((row) => String(row.props.accessibilityLabel));
    expect(settings).toEqual(["Notificaciones", "Dejar de ver como Diego"]);
    expect(screen.queryByTestId("profile-group-help")).toBeNull();
    expect(screen.queryByText("Preguntas frecuentes")).toBeNull();
    expect(screen.getByRole("link", { name: "Política de privacidad" })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Dejar de ver como Diego" }));
    await waitFor(() => expect(screen.getByRole("header", { name: "Inicio" })).toBeOnTheScreen());
    expect(calls).toEqual([{ method: "DELETE", path: "/api/v1/impersonations/current" }]);
    expect(screen.getByText("Dejaste de ver la app como Diego Rojas.")).toBeOnTheScreen();
  });

  it("offers «Ver la app como…» only to an Administrator who is not already seeing the app as someone", async () => {
    const runtime = createStaffRuntime(routeFetcher(routes(() => trainerProfile, [])), "trainer");
    const screen = await render(<App runtime={runtime} />);

    await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
      timeout: 10_000,
    });
    await fireEvent.press(screen.getByTestId("tab-profile"));
    await waitFor(() => expect(screen.getByText("Diego Rojas")).toBeOnTheScreen());
    expect(screen.queryByRole("button", { name: "Ver la app como…" })).not.toBeOnTheScreen();
  });

  // FIX-090: the team is named in the app's words, «instructora».
  it("names the roles it can show when nobody can be seen yet", async () => {
    const runtime = createStaffRuntime(
      routeFetcher({
        ...routes(() => administrator, []),
        "/api/v1/administrator/staff-members": () =>
          jsonResponse({ ...staffPage, items: [staffPage.items[4]] }),
      }),
      "administrator",
    );
    const screen = await render(<App runtime={runtime} />);

    await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
      timeout: 10_000,
    });
    await fireEvent.press(screen.getByTestId("tab-profile"));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Ver la app como…" })).toBeOnTheScreen(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Ver la app como…" }));
    expect(await screen.findByText("Nadie a quien ver todavía")).toBeOnTheScreen();
    // Redesign round 2 (E-D23a): the title alone, no «Cuando actives a…».
    expect(screen.queryByText(/^Cuando actives a/)).toBeNull();
    // Board E-D23a: the side drawing in its 148 pt disc, the block at the top
    // of the space under the aviso.
    expect(screen.getByTestId("empty-state-illustration")).toHaveStyle({ height: 168, width: 240 });
    const block = screen.getByText("Nadie a quien ver todavía").parent;
    expect(StyleSheet.flatten(block?.parent?.props.style)).not.toHaveProperty("justifyContent");
  });
});

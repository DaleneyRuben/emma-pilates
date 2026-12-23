import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { openProfile, profile, readRoutes } from "./profile-test-support";

jest.setTimeout(20_000);

const notificationRoutes = {
  "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 2 }),
  "/api/v1/notifications?limit=50": () =>
    jsonResponse({
      items: [
        {
          id: "n1",
          category: "booking_schedule",
          type: "session_cancelled",
          title: "Clase cancelada",
          message: "Tu clase de Reformer Pilates fue cancelada.",
          destinationType: "session",
          destinationId: "session-1",
          createdAt: new Date(Date.now() - 40 * 60_000).toISOString(),
          readAt: null,
        },
        {
          id: "n2",
          category: "subscription_payment",
          type: "subscription_expiring",
          title: "Tu plan vence pronto",
          message: "Tu plan vence en 3 días.",
          destinationType: "subscription",
          destinationId: "subscription-1",
          createdAt: new Date(Date.now() - 3 * 24 * 60 * 60_000).toISOString(),
          readAt: new Date(Date.now() - 2 * 24 * 60 * 60_000).toISOString(),
        },
      ],
      hasMore: false,
      nextCursor: null,
    }),
};

// Holds the profile request until `release` runs, so Perfil mounts while the
// profile query is still pending (a cold cache), as it never is through Inicio
// against a local API.
function gatedProfileFetcher() {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const fetcher = routeFetcher(readRoutes);
  const gated = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const method = init?.method?.toUpperCase() ?? "GET";
    if (method === "GET" && String(input).endsWith("/api/v1/clients/current")) {
      await gate;
    }
    return fetcher(input, init);
  }) as unknown as typeof globalThis.fetch;
  return { fetcher: gated, release: () => release() };
}

async function openPerfilTab(runtime: ReturnType<typeof createClientRuntime>) {
  const screen = await render(<App runtime={runtime} />);
  await waitFor(
    () => {
      expect(screen.getByRole("tab", { name: /Perfil/ })).toBeOnTheScreen();
    },
    { timeout: 10_000 },
  );
  await fireEvent.press(screen.getByRole("tab", { name: /Perfil/ }));
  return screen;
}

describe("Client Profile", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // MOB-051: the hook count must not change when the profile query settles.
  it("shows the profile once a pending profile request answers", async () => {
    const { fetcher, release } = gatedProfileFetcher();
    const screen = await openPerfilTab(createClientRuntime(fetcher));

    await waitFor(() => {
      expect(screen.getByLabelText("Cargando perfil")).toBeOnTheScreen();
    });
    // Follow-up 317 (C18a): Perfil keeps its plank while it loads.
    expect(screen.getByTestId("ground-decoration-plank")).toBeOnTheScreen();

    release();

    await waitFor(() => {
      expect(screen.getByText("Sofía Guzmán")).toBeOnTheScreen();
    });
    expect(screen.getByText("sofia@example.com")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeOnTheScreen();
  });

  it("recovers from a failed profile request when Reintentar succeeds", async () => {
    // Inicio and Perfil both mount the profile query, so it keeps failing until
    // the spec lets Reintentar succeed; a single failure could be overtaken by
    // the second mount's refetch.
    let failing = true;
    const screen = await openPerfilTab(
      createClientRuntime(
        routeFetcher({
          ...readRoutes,
          "/api/v1/clients/current": () =>
            failing
              ? jsonResponse({ code: "internal_error", status: 500 }, 500)
              : jsonResponse(profile),
        }),
      ),
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
    });
    expect(screen.getByText("No pudimos cargar tu perfil.")).toBeOnTheScreen();
    // Follow-up 317 (C18a2): and when it fails.
    expect(screen.getByTestId("ground-decoration-plank")).toBeOnTheScreen();

    failing = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));

    await waitFor(() => {
      expect(screen.getByText("Sofía Guzmán")).toBeOnTheScreen();
    });
    expect(screen.queryByText("No pudimos cargar tu perfil.")).not.toBeOnTheScreen();
  });

  // Follow-up 227 (C18): the rows are v2 icon rows; follow-up 293 groups
  // them under Tu plan, Ajustes and Ayuda (profile-groups.spec.tsx).
  it("draws every row as an icon row on a 40 pt disc", async () => {
    const screen = await openProfile();

    // Finding 70: one evaluation row; «Mis evaluaciones» lives inside it.
    expect(screen.queryByRole("button", { name: "Mis evaluaciones" })).toBeNull();
    // Rosa Emma (C18): every row's icon sits on a 36 pt 50 disc.
    // Follow-up 332 (M4) adds «El estudio» to Ayuda.
    const discs = screen.getAllByTestId("profile-row-disc");
    expect(discs).toHaveLength(8);
    expect(discs[0]).toHaveStyle({ backgroundColor: "#EFE1DD", height: 40, width: 40 });
    // Audit CH-13 (C18 fila): gap 10, padding 6/0 (344u), 60 pt in all.
    expect(screen.getByRole("button", { name: "Facturas" })).toHaveStyle({
      gap: 10,
      minHeight: 60,
      paddingVertical: 6,
    });
    expect(screen.getAllByTestId("profile-row-divider")[0]).toHaveStyle({
      height: 1,
    });
    // The identity is the 600 hero under the «Perfil» band.
    expect(screen.getByRole("header", { name: "Perfil" })).toBeOnTheScreen();
    // Follow-up 292: «Cerrar sesión» in Destructivo, as in the Staff app.
    expect(screen.getByText("Cerrar sesión")).toHaveStyle({ color: "#A04640" });
    // PAY-005 retired Credit: Perfil has no «Mi crédito» row.
    expect(screen.queryByRole("button", { name: /Mi crédito/ })).toBeNull();
  });

  // FIX-060 (walkthrough finding 85): the owner lists every active Client as
  // a contact, so Perfil no longer asks, even where the API still answers.
  it("has no «Recibir promociones» switch nor its note", async () => {
    const screen = await openProfile(
      createClientRuntime(
        routeFetcher({
          ...readRoutes,
          "/api/v1/clients/current/promotions-consent": () =>
            jsonResponse({ consented: false, consentedAt: null }),
        }),
      ),
    );

    expect(screen.getByRole("button", { name: "Notificaciones" })).toBeOnTheScreen();
    // Lets a promotions consent read settle, as the switch once waited for it.
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByText(/Recibir promociones/)).toBeNull();
    expect(screen.queryByText(/enviarte ofertas del estudio/)).toBeNull();
  });

  it("shows the account summary and the Plan status row", async () => {
    const screen = await openProfile();

    expect(screen.getByText("sofia@example.com")).toBeOnTheScreen();
    expect(screen.getByText("🇧🇴 +591 70011004")).toBeOnTheScreen();
    expect(screen.getByText("Plan vencido")).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: /^Plan actual, .*, Plan vencido$/ }),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeOnTheScreen();
  });

  // Round 1.7.0: Perfil said «8 de 8» with «Plan vencido» and Mi plan «0 de 8».
  it("leaves nothing in the ring of an expired Plan, as Mi plan does", async () => {
    const screen = await openProfile();
    const ring = within(screen.getByTestId("profile-plan"));

    expect(ring.getByText("0")).toBeOnTheScreen();
    expect(ring.getByText("de 8")).toBeOnTheScreen();
    expect(ring.queryByText("3")).toBeNull();
  });

  it("opens the expired Plan detail with a purchase action", async () => {
    const screen = await openProfile();

    await fireEvent.press(screen.getByRole("button", { name: /^Plan actual, .*, Plan vencido$/ }));

    await waitFor(() => {
      expect(screen.getByText(/^Último plan · /)).toBeOnTheScreen();
    });
    // Round 2 C12b: Mi plan drops the «Plan vencido» tag; «Venció el …» says it.
    expect(screen.getByText(/^Venció el /)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
  });

  it("asks for confirmation in the sheet before logging out", async () => {
    const runtime = createClientRuntime(routeFetcher(readRoutes));
    const screen = await openProfile(runtime);

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar sesión" }));

    // UX-002: the design's sheet, not a native alert.
    const sheet = within(screen.getByTestId("logout-sheet"));
    expect(sheet.getByText("¿Cerrar sesión?")).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByTestId("logout-sheet")).toBeNull();
    expect(runtime.sessionManager.logout).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar sesión" }));
    await fireEvent.press(screen.getByTestId("logout-confirm"));

    await waitFor(() => {
      expect(runtime.sessionManager.logout).toHaveBeenCalled();
    });
  });

  it("shows the unread count on the Notificaciones row and opens the inbox", async () => {
    const screen = await openProfile(
      createClientRuntime(routeFetcher({ ...readRoutes, ...notificationRoutes })),
    );

    // C18: the row says the count as its value; the pill is on the Inicio bell.
    await waitFor(() => {
      expect(screen.getByText("2 sin leer")).toBeOnTheScreen();
    });
    // MOB-070: the footer reads the installed app version, not a hard-coded 1.0.
    expect(screen.getByText("Emma Pilates Studio · versión 1.0.1")).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", {
        name: "Notificaciones, 2 sin leer",
      }),
    );

    await waitFor(() => {
      expect(screen.getByText(/^Nuevas · \d+$/)).toBeOnTheScreen();
    });
    expect(screen.getByText("Tu clase de Reformer Pilates fue cancelada.")).toBeOnTheScreen();
    expect(screen.getByText("Tu plan vence en 3 días.")).toBeOnTheScreen();
  });

  it("opens the change password step from Perfil", async () => {
    const screen = await openProfile();

    await fireEvent.press(screen.getByRole("button", { name: "Cambiar contraseña" }));

    await waitFor(() => {
      expect(screen.getByLabelText("Contraseña actual")).toBeOnTheScreen();
    });
    expect(screen.getByRole("button", { name: "Guardar contraseña" })).toBeOnTheScreen();
  });

  // Walkthrough n.º 75: saving returns to Perfil with the confirmation toast.
  it("returns to Perfil with «Contraseña actualizada» after saving", async () => {
    const screen = await openProfile(
      createClientRuntime(
        routeFetcher({
          ...readRoutes,
          "PATCH /api/v1/accounts/current/password": () => new Response(null, { status: 204 }),
        }),
      ),
    );

    await fireEvent.press(screen.getByRole("button", { name: "Cambiar contraseña" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Contraseña actual")).toBeOnTheScreen();
    });
    await fireEvent.changeText(screen.getByLabelText("Contraseña actual"), "Emma2026lucia");
    await fireEvent.changeText(screen.getByLabelText("Contraseña nueva"), "Reformer2026lm");
    await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "Reformer2026lm");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar contraseña" }));

    await waitFor(() => {
      expect(screen.getByText("Contraseña actualizada")).toBeOnTheScreen();
    });
    expect(screen.getByRole("button", { name: "Cambiar contraseña" })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(screen.queryByText("Contraseña actualizada")).toBeNull();
  });

  it("opens «Envíanos tu opinión» from Perfil (REL-012)", async () => {
    const screen = await openProfile();

    await fireEvent.press(screen.getByRole("button", { name: "Envíanos tu opinión" }));

    await waitFor(() => {
      expect(screen.getByLabelText("Comentario")).toBeOnTheScreen();
    });
    // Walkthrough n.º 15: always on; a tap marks what is missing.
    expect(screen.getByRole("button", { name: "Enviar comentario" })).toBeEnabled();
  });

  it("edits the name and phone and saves them through the API", async () => {
    const saved = jest.fn();
    // Perfil refetches when it regains focus (UX-004), so the read answers
    // with the saved profile once the PATCH has landed, as the API does.
    let current: { name: string; phone: string | null } = profile;
    const screen = await openProfile(
      createClientRuntime(
        routeFetcher({
          ...readRoutes,
          "/api/v1/clients/current": () => jsonResponse(current),
          "PATCH /api/v1/clients/current": (init) => {
            saved(JSON.parse(String(init?.body)));
            current = { ...profile, name: "Sofía Guzmán Vega", phone: "+51 912345678" };
            return jsonResponse(current);
          },
        }),
      ),
    );

    await fireEvent.press(screen.getByRole("button", { name: "Editar" }));
    await waitFor(() => {
      expect(screen.getByText("Editar perfil")).toBeOnTheScreen();
    });
    expect(screen.getByLabelText("Nombre")).toHaveProp("value", "Sofía Guzmán");
    // The email is editable since IDN-008; unchanged, it sends no request.
    expect(screen.getByLabelText("Correo electrónico")).toHaveProp("value", "sofia@example.com");

    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Sofía Guzmán Vega");
    // FIX-037: the mobile is required here too, with its country.
    await fireEvent.changeText(screen.getByLabelText("Celular"), "");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(
      screen.getByRole("alert", {
        name: "Escribe tu celular.",
      }),
    ).toBeOnTheScreen();
    expect(saved).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("button", { name: "País: Bolivia, +591" }));
    await fireEvent.press(screen.getAllByRole("button", { name: "Perú, +51" })[0]);
    await fireEvent.changeText(screen.getByLabelText("Celular"), "912 345 678");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => {
      expect(saved).toHaveBeenCalledWith({
        name: "Sofía Guzmán Vega",
        phone: "+51 912345678",
      });
      expect(screen.getByText("Sofía Guzmán Vega")).toBeOnTheScreen();
    });
    expect(screen.queryByText("Editar perfil")).not.toBeOnTheScreen();
  });
});

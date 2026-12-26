import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Keyboard } from "react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { openProfile, profile, readRoutes } from "./profile-test-support";

jest.setTimeout(20_000);

const pending = {
  email: "sofia.nueva@example.com",
  requestedAt: "2026-09-24T15:00:00.000Z",
  expiresAt: "2026-09-25T15:00:00.000Z",
};
const changeLink =
  "https://links.emmapilates.test/client/authentication/confirm-email-change?token=change-secret";

async function openEditProfile(runtime: ReturnType<typeof createClientRuntime>) {
  const screen = await openProfile(runtime);
  await fireEvent.press(screen.getByRole("button", { name: "Editar" }));
  await waitFor(() => {
    expect(screen.getByText("Editar perfil")).toBeOnTheScreen();
  });
  return screen;
}

describe("Client email change", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // 1-58: requests that never arrive said nothing and left the links off.
  it("says each request that never reached the server, with its link back on", async () => {
    const offline = () => {
      throw new TypeError("Network request failed");
    };
    const screen = await openEditProfile(
      createClientRuntime(
        routeFetcher({
          ...readRoutes,
          "/api/v1/accounts/current/email-change": () => jsonResponse({ pending }),
          "PATCH /api/v1/clients/current": offline,
          "POST /api/v1/accounts/current/email-change/resends": offline,
          "DELETE /api/v1/accounts/current/email-change": offline,
        }),
      ),
    );

    for (const [name, failure] of [
      ["Reenviar correo", "No pudimos reenviar el correo. Inténtalo de nuevo."],
      ["Cancelar cambio", "No pudimos cancelar el cambio. Inténtalo de nuevo."],
      ["Guardar cambios", "No pudimos guardar los cambios. Inténtalo de nuevo."],
    ] as const) {
      await fireEvent.press(await screen.findByRole("button", { name }));
      expect(await screen.findByText(failure)).toBeOnTheScreen();
      expect(screen.getByRole("button", { name })).toBeEnabled();
    }
  });

  it("asks to change the email on save and shows the pending state with resend and cancel", async () => {
    const calls: string[] = [];
    let current: typeof pending | null = null;
    const screen = await openEditProfile(
      createClientRuntime(
        routeFetcher({
          ...readRoutes,
          "/api/v1/accounts/current/email-change": () => jsonResponse({ pending: current }),
          "POST /api/v1/accounts/current/email-change": (init) => {
            calls.push(`request ${JSON.parse(String(init?.body)).email}`);
            current = pending;
            return jsonResponse({ status: "verification_required", email: pending.email }, 202);
          },
          "PATCH /api/v1/clients/current": (init) => {
            calls.push(`patch ${String(init?.body)}`);
            return jsonResponse(profile);
          },
          "POST /api/v1/accounts/current/email-change/resends": () => {
            calls.push("resend");
            return jsonResponse({ status: "verification_required" }, 202);
          },
          "DELETE /api/v1/accounts/current/email-change": () => {
            calls.push("cancel");
            current = null;
            return new Response(null, { status: 204 });
          },
        }),
      ),
    );

    expect(screen.getByLabelText("Correo electrónico")).not.toHaveProp("editable", false);
    // FIX-037: with Bolivia chosen, a number that is not a Bolivian mobile is
    // refused before the save.
    await fireEvent.changeText(screen.getByLabelText("Celular"), "5123456");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(screen.getByText("Ese número no parece un celular de Bolivia.")).toBeOnTheScreen();
    expect(calls).toEqual([]);
    // Decision §19.20: the +591 is implicit and sent.
    await fireEvent.changeText(screen.getByLabelText("Celular"), "7001 1004");
    expect(
      screen.queryByText("Para cambiar tu correo, escríbenos al estudio."),
    ).not.toBeOnTheScreen();

    const dismiss = jest.spyOn(Keyboard, "dismiss").mockImplementation(() => undefined);
    await fireEvent.changeText(
      screen.getByLabelText("Correo electrónico"),
      "Sofia.Nueva@example.com",
    );
    await fireEvent.press(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => {
      expect(screen.getByText("Revisa tu correo nuevo")).toBeOnTheScreen();
    });
    // C22b (Rosa Emma): the pending notice is the soft 50 inset with its
    // 1 pt 200 rule, inside the fields' white card.
    expect(screen.getByLabelText("Cambio de correo pendiente")).toHaveStyle({
      backgroundColor: "#FAF7F2",
      borderColor: "#DABDB8",
      borderWidth: 1,
    });
    expect(screen.getByText("Revisa tu correo nuevo")).toHaveStyle({
      color: "#4A4A4A",
      fontFamily: "FiraSans_500Medium",
    });
    expect(screen.getByText("Reenviar correo")).toHaveStyle({ color: "#93615D" });
    // The card sits under the fields: the keyboard must not hide it.
    expect(dismiss).toHaveBeenCalled();
    dismiss.mockRestore();
    expect(calls).toEqual([
      `patch ${JSON.stringify({ name: "Sofía Guzmán", phone: "+591 70011004" })}`,
      "request Sofia.Nueva@example.com",
    ]);
    // Round 2 (C22p): one short line, the link and when it expires.
    expect(
      screen.getByText("Te enviamos un enlace a sofia.nueva@example.com. Vence en 24 horas."),
    ).toBeOnTheScreen();
    // The current address stays the login until the link is opened.
    expect(screen.getByLabelText("Correo electrónico")).toHaveProp("value", "sofia@example.com");
    expect(screen.getByText("Editar perfil")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Reenviar correo" }));
    await waitFor(() => {
      expect(calls).toContain("resend");
    });
    expect(screen.getByText("Te enviamos otro enlace.")).toBeOnTheScreen();
    expect(screen.queryByRole("alert", { name: "Te enviamos otro enlace." })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Cancelar cambio" }));
    await waitFor(() => {
      expect(calls).toContain("cancel");
      expect(screen.queryByText("Revisa tu correo nuevo")).not.toBeOnTheScreen();
    });
  });

  // E21 (redesign-coverage): a failed resend or cancel is an error, with the
  // alert icon, never the quiet line a success uses.
  it("says a failed resend and a failed cancel as errors", async () => {
    const screen = await openEditProfile(
      createClientRuntime(
        routeFetcher({
          ...readRoutes,
          "/api/v1/accounts/current/email-change": () => jsonResponse({ pending }),
          "POST /api/v1/accounts/current/email-change/resends": () =>
            jsonResponse({ code: "unexpected_error", status: 500 }, 500),
          "DELETE /api/v1/accounts/current/email-change": () =>
            jsonResponse({ code: "unexpected_error", status: 500 }, 500),
        }),
      ),
    );

    await waitFor(() => expect(screen.getByText("Revisa tu correo nuevo")).toBeOnTheScreen());
    await fireEvent.press(screen.getByRole("button", { name: "Reenviar correo" }));
    expect(
      await screen.findByRole("alert", {
        name: "No pudimos reenviar el correo. Inténtalo de nuevo.",
      }),
    ).toHaveStyle({ fontSize: 16 });
    await fireEvent.press(screen.getByRole("button", { name: "Cancelar cambio" }));
    expect(
      await screen.findByRole("alert", {
        name: "No pudimos cancelar el cambio. Inténtalo de nuevo.",
      }),
    ).toHaveStyle({ fontSize: 16 }); // C22p3, C22p4: a request's error in cuerpo.
  });

  it("saves name and phone only when the email did not change", async () => {
    const calls: string[] = [];
    const screen = await openEditProfile(
      createClientRuntime(
        routeFetcher({
          ...readRoutes,
          "/api/v1/accounts/current/email-change": () => jsonResponse({ pending: null }),
          "POST /api/v1/accounts/current/email-change": () => {
            calls.push("request");
            return jsonResponse({}, 202);
          },
          "PATCH /api/v1/clients/current": () => {
            calls.push("patch");
            return jsonResponse(profile);
          },
        }),
      ),
    );

    await fireEvent.press(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => {
      expect(screen.queryByText("Editar perfil")).not.toBeOnTheScreen();
    });
    expect(calls).toEqual(["patch"]);
  });

  // FIX-037 review: a Client with no phone yet still saves her name; the
  // untouched stored phone goes back as it was.
  it("saves the name of a Client who has no phone yet", async () => {
    const bodies: unknown[] = [];
    const withoutPhone = { ...profile, phone: null };
    const screen = await openEditProfile(
      createClientRuntime(
        routeFetcher({
          ...readRoutes,
          "/api/v1/clients/current": () => jsonResponse(withoutPhone),
          "/api/v1/accounts/current/email-change": () => jsonResponse({ pending: null }),
          "PATCH /api/v1/clients/current": (init) => {
            bodies.push(JSON.parse(String(init?.body)));
            return jsonResponse(withoutPhone);
          },
        }),
      ),
    );

    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Sofía Guzmán Vega");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => {
      expect(bodies).toEqual([{ name: "Sofía Guzmán Vega", phone: null }]);
    });
  });

  it("confirms the change from the link while signed in and refreshes the profile", async () => {
    let email = "sofia@example.com";
    const runtime = createClientRuntime(
      routeFetcher({
        ...readRoutes,
        "/api/v1/clients/current": () => jsonResponse({ ...profile, email }),
      }),
    );
    runtime.linkSource.getInitialURL = async () => changeLink;
    runtime.authenticationApi.completeEmailChange = jest.fn(async () => {
      email = "sofia.nueva@example.com";
      return { status: "changed" as const };
    });
    const screen = await render(<App runtime={runtime} />);

    await waitFor(
      () => {
        expect(screen.getByText("Tu correo cambió")).toBeOnTheScreen();
      },
      { timeout: 10_000 },
    );
    expect(runtime.authenticationApi.completeEmailChange).toHaveBeenCalledWith("change-secret");

    await fireEvent.press(screen.getByRole("button", { name: "Ir al inicio" }));

    await waitFor(() => {
      expect(screen.getByRole("tab", { name: /Perfil/ })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("tab", { name: /Perfil/ }));
    await waitFor(() => {
      expect(screen.getByText("sofia.nueva@example.com")).toBeOnTheScreen();
    });
  });

  it("confirms the change from the link while signed out and returns to Login", async () => {
    const runtime = createClientRuntime(routeFetcher(readRoutes));
    runtime.sessionManager.restore.mockResolvedValue(null);
    runtime.linkSource.getInitialURL = async () => changeLink;
    runtime.authenticationApi.completeEmailChange = jest
      .fn()
      .mockResolvedValue({ status: "expired" });
    const screen = await render(<App runtime={runtime} />);

    await waitFor(
      () => {
        expect(screen.getByText("Enlace vencido")).toBeOnTheScreen();
      },
      { timeout: 10_000 },
    );

    await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));

    await waitFor(() => {
      expect(screen.getByText("Iniciar sesión")).toBeOnTheScreen();
    });
  });

  // 1-57 (Android): only closing the app made it ask again.
  it("asks again when the same link is tapped in the open app after no answer", async () => {
    const runtime = createClientRuntime(routeFetcher(readRoutes));
    runtime.sessionManager.restore.mockResolvedValue(null);
    runtime.linkSource.getInitialURL = async () => changeLink;
    let tap: (event: { url: string }) => void = () => undefined;
    runtime.linkSource.addEventListener = ((_type: string, listener: typeof tap) => {
      tap = listener;
      return { remove: () => undefined };
    }) as never;
    runtime.authenticationApi.completeEmailChange = jest
      .fn()
      .mockRejectedValueOnce(new TypeError("Network request failed"))
      .mockResolvedValue({ status: "changed" });
    const screen = await render(<App runtime={runtime} />);
    await waitFor(
      () => expect(screen.getByText("No pudimos verificar tu enlace")).toBeOnTheScreen(),
      { timeout: 10_000 },
    );

    await act(async () => tap({ url: changeLink }));

    expect(await screen.findByText("Tu correo cambió")).toBeOnTheScreen();
  });
});

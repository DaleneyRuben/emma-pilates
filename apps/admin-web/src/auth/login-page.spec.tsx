import { screen, waitFor } from "@testing-library/react";
import { http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { emptyPageHandlers } from "../test/page-handlers";
import { renderAdmin } from "../test/render-admin";
import {
  paolaPrincipal,
  signedInHandlers,
  signedOutHandlers,
} from "../test/session-handlers";

const loginPath = "/api/v1/admin-web/authentication-sessions";

const fillLogin = async (
  user: ReturnType<typeof renderAdmin>["user"],
  email = "paola.mendoza@example.com",
  password = "emma-local-2026",
) => {
  await user.type(
    await screen.findByRole("textbox", { name: "Correo electrónico" }),
    email,
  );
  await user.type(screen.getByLabelText("Contraseña"), password);
  await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));
};

describe("AW01 Login", () => {
  useMockServer();
  beforeEach(() => server.use(...signedOutHandlers()));

  it("signs in and returns to the page the Administrator wanted", async () => {
    let body: unknown;
    server.use(
      http.post(apiUrl(loginPath), async ({ request }) => {
        body = await request.json();
        server.use(...signedInHandlers(), ...emptyPageHandlers());
        return jsonResponse(paolaPrincipal, 201);
      }),
    );
    const { router, user } = renderAdmin("/horario/nutricion?page=2");

    await fillLogin(user);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Evaluaciones",
      }),
    ).toBeInTheDocument();
    expect(router.state.location.href).toBe(
      "/horario/nutricion?page=2&pageSize=20",
    );
    expect(body).toEqual({
      email: "paola.mendoza@example.com",
      password: "emma-local-2026",
    });
  });

  it("opens Inicio after a direct sign-in", async () => {
    server.use(
      http.post(apiUrl(loginPath), () => {
        server.use(...signedInHandlers());
        return jsonResponse(paolaPrincipal, 201);
      }),
    );
    const { user } = renderAdmin("/iniciar-sesion");

    await fillLogin(user);

    expect(
      await screen.findByRole("heading", { level: 1, name: /^Buen/ }),
    ).toBeInTheDocument();
  });

  it("shows one neutral message for every rejection and keeps what was typed", async () => {
    server.use(
      http.post(apiUrl(loginPath), () =>
        problemResponse(401, "authentication_failed"),
      ),
    );
    const { user } = renderAdmin("/iniciar-sesion");

    await fillLogin(user, "camila.rojas@example.com");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El correo o la contraseña no son correctos.",
    );
    expect(
      screen.getByRole("textbox", { name: "Correo electrónico" }),
    ).toHaveValue("camila.rojas@example.com");
    // Walkthrough of 2026-11-02: the brand without the tagline.
    expect(screen.queryByText(/Bienestar/)).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Inicia sesión",
    );
  });

  // DES-007 (follow-up 239): the logo beside a visible title.
  it("shows the studio's logo beside a visible title", async () => {
    renderAdmin("/iniciar-sesion");

    expect(
      await screen.findByRole("img", { name: "Emma Pilates Studio" }),
    ).toHaveAttribute("src", "/emma-logo.png");
    expect(
      screen.getByRole("heading", { level: 1, name: "Inicia sesión" }),
    ).not.toHaveClass("sr-only");
    expect(
      screen.getByText("Para Administración y Coordinación."),
    ).toBeInTheDocument();
  });

  it("counts down the server's Retry-After before allowing another attempt", async () => {
    server.use(
      http.post(apiUrl(loginPath), () =>
        problemResponse(429, "login_throttled", {
          headers: { "Retry-After": "2" },
        }),
      ),
    );
    const { user } = renderAdmin("/iniciar-sesion");

    await fillLogin(user);

    // DES-007: a neutral pause like recovery's, not an error.
    const wait = await screen.findByRole("status");
    expect(wait).toHaveTextContent(
      "Demasiados intentos. Intenta de nuevo en un momento.",
    );
    expect(wait).toHaveTextContent("Podrás intentarlo en 0:02.");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Iniciar sesión" }),
    ).toBeDisabled();

    expect(
      await screen.findByText("Podrás intentarlo en 0:01.", undefined, {
        timeout: 2000,
      }),
    ).toBeInTheDocument();
    await waitFor(
      () =>
        expect(
          screen.getByRole("button", { name: "Iniciar sesión" }),
        ).toBeEnabled(),
      { timeout: 3000 },
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  // Nobody is told they tried too often when the server is only busy.
  it("asks for a few seconds when the line for password checks is full", async () => {
    server.use(
      http.post(apiUrl(loginPath), () =>
        problemResponse(429, "password_checks_busy", {
          headers: { "Retry-After": "5" },
        }),
      ),
    );
    const { user } = renderAdmin("/iniciar-sesion");

    await fillLogin(user);

    const wait = await screen.findByRole("status");
    expect(wait).toHaveTextContent("Danos unos segundos.");
    expect(wait).toHaveTextContent("Podrás intentarlo en 0:05.");
    expect(wait).not.toHaveTextContent("Demasiados intentos");
    expect(
      screen.getByRole("button", { name: "Iniciar sesión" }),
    ).toBeDisabled();
  });

  it("asks for a valid email and a password before calling the backend", async () => {
    const { user } = renderAdmin("/iniciar-sesion");

    await user.click(
      await screen.findByRole("button", { name: "Iniciar sesión" }),
    );

    expect(
      screen.getByRole("textbox", { name: "Correo electrónico" }),
    ).toHaveAccessibleDescription("Escribe un correo electrónico válido.");
    expect(screen.getByLabelText("Contraseña")).toHaveAccessibleDescription(
      "Escribe tu contraseña.",
    );
  });

  it("explains a failure that is not a rejection without blaming the credentials", async () => {
    server.use(
      http.post(apiUrl(loginPath), () => problemResponse(503, "not_ready")),
    );
    const { user } = renderAdmin("/iniciar-sesion");

    await fillLogin(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos iniciar sesión. Inténtalo de nuevo en unos minutos.",
    );
  });

  it("sends an untrusted address back to the panel's usual link instead of asking to wait", async () => {
    server.use(
      http.post(apiUrl(loginPath), () =>
        problemResponse(403, "untrusted_origin"),
      ),
    );
    const { user } = renderAdmin("/iniciar-sesion");

    await fillLogin(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No podemos iniciar sesión desde esta dirección. Abre el panel desde su enlace habitual.",
    );
  });

  it("leads to password recovery and shows the notice it was sent back with", async () => {
    renderAdmin("/iniciar-sesion?notice=activated");

    expect(
      await screen.findByRole("link", { name: "¿Olvidaste tu contraseña?" }),
    ).toHaveAttribute("href", "/recuperar-contrasena");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Tu cuenta está activa. Inicia sesión con tu nueva contraseña.",
    );
  });
});

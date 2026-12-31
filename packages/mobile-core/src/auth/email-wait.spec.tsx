import { act, fireEvent, render, waitFor } from "@testing-library/react-native";

import type { AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";
import { createEmailRequestLog } from "./email-request-log";

const sent = { registrationContinuation: "continuation", status: "verification_required" };

function createApiMock(overrides: Partial<AuthenticationApi> = {}): AuthenticationApi {
  return {
    correctRegistrationEmail: jest.fn(async ({ email }: { email: string }) => ({
      email,
      status: "verification_required",
    })),
    readRegistrationStatus: jest.fn().mockResolvedValue("pending"),
    register: jest.fn(async ({ email }: { email: string }) => ({ ...sent, email })),
    resendRegistrationVerification: jest.fn().mockResolvedValue(sent),
    ...overrides,
  } as unknown as AuthenticationApi;
}

type FlowScreen = Awaited<ReturnType<typeof render>>;

const press = (screen: FlowScreen, name: string) =>
  fireEvent.press(screen.getByRole("button", { name }));

async function fillForm(screen: FlowScreen, email = "gilian@example.com") {
  await press(screen, "Regístrate");
  await fireEvent.changeText(screen.getByLabelText("Nombre"), "Gilian Tejada");
  await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), email);
  await fireEvent.changeText(screen.getByLabelText("Celular"), "62300013");
  await fireEvent.changeText(screen.getByLabelText("Contraseña"), "pilates2026");
  await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "pilates2026");
  await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
}

const later = (seconds: number) =>
  act(async () => {
    jest.advanceTimersByTime(seconds * 1_000);
  });

const minuteNotice = "Espera un minuto y vuelve a intentar.";
const severalNotice = "Ya pediste varios correos. Podrás intentarlo más tarde.";

// V03-24: twice in a minute sends one email, so the phone says to wait
// instead of «Revisa tu correo». It never asks the server, which keeps quiet.
describe("asking again for an email this phone just asked for", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: Date.UTC(2026, 10, 27, 15) });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  async function registerTwice(api: AuthenticationApi) {
    const screen = await render(<AuthenticationFlow api={api} />);
    await fillForm(screen);
    await press(screen, "Crear cuenta");
    expect(screen.getByText("Revisa tu correo")).toBeOnTheScreen();
    await later(20);
    await press(screen, "Volver a Iniciar sesión");
    await fillForm(screen, "Gilian@example.com ");
    await press(screen, "Crear cuenta");
    return screen;
  }

  it("says how long is left on «Crear cuenta» and calls nobody", async () => {
    const api = createApiMock();
    const screen = await registerTwice(api);

    expect(screen.getByRole("alert", { name: minuteNotice })).toBeOnTheScreen();
    expect(screen.getByText("Podrás intentarlo en 0:40.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Crear cuenta" })).toBeDisabled();
    expect(api.register).toHaveBeenCalledTimes(1);

    await later(40);
    expect(screen.queryByText(minuteNotice)).toBeNull();
    await press(screen, "Crear cuenta");
    expect(api.register).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Revisa tu correo")).toBeOnTheScreen();
  });

  it("lifts the wait for another address and holds it again for the first", async () => {
    const api = createApiMock();
    const screen = await registerTwice(api);
    const email = screen.getByLabelText("Correo electrónico");

    await fireEvent.changeText(email, "otra@example.com");
    expect(screen.queryByText(minuteNotice)).toBeNull();
    expect(screen.getByRole("button", { name: "Crear cuenta" })).toBeEnabled();

    await fireEvent.changeText(email, "gilian@example.com");
    expect(screen.getByText(minuteNotice)).toBeOnTheScreen();

    await fireEvent.changeText(email, "otra@example.com");
    await press(screen, "Crear cuenta");
    expect(api.register).toHaveBeenLastCalledWith(
      expect.objectContaining({ email: "otra@example.com" }),
    );
  });

  it("does not count a form with a mistake", async () => {
    const api = createApiMock();
    const screen = await render(<AuthenticationFlow api={api} />);
    await fillForm(screen);
    await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "otra");
    await press(screen, "Crear cuenta");
    await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "pilates2026");
    await press(screen, "Crear cuenta");

    expect(api.register).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Revisa tu correo")).toBeOnTheScreen();
  });

  it("says so in other words when the hour's five are spent", async () => {
    const api = createApiMock();
    const log = createEmailRequestLog();
    for (let asked = 0; asked < 5; asked += 1) {
      await log.send("gilian@example.com", async () => undefined);
      jest.setSystemTime(Date.now() + 60_000);
    }
    const screen = await render(<AuthenticationFlow api={api} emailRequestLog={log} />);
    await fillForm(screen);
    await press(screen, "Crear cuenta");

    expect(screen.getByRole("alert", { name: severalNotice })).toBeOnTheScreen();
    expect(screen.queryByText(minuteNotice)).toBeNull();
    expect(screen.getByText("Podrás intentarlo en 55:00.")).toBeOnTheScreen();
    expect(api.register).not.toHaveBeenCalled();
  });

  it("counts down on «Reenviar correo» after registering, and then sends", async () => {
    const api = createApiMock();
    const screen = await render(<AuthenticationFlow api={api} />);
    await fillForm(screen);
    await press(screen, "Crear cuenta");
    await later(15);
    await press(screen, "No me llegó");

    expect(screen.getByRole("button", { name: "Reenviar en 0:45" })).toBeDisabled();
    // The phone only knows it asked: it cannot say an email went out.
    expect(screen.getByText(minuteNotice)).toBeOnTheScreen();
    expect(screen.queryByText(/sigue sirviendo/)).toBeNull();
    await later(45);
    await press(screen, "Reenviar correo");
    expect(api.resendRegistrationVerification).toHaveBeenCalledTimes(1);

    await press(screen, "No me llegó");
    expect(screen.getByRole("button", { name: "Reenviar en 1:00" })).toBeDisabled();
  });

  it("holds a correction to an address just asked for, and lets another go", async () => {
    const api = createApiMock();
    const screen = await render(<AuthenticationFlow api={api} />);
    await fillForm(screen);
    await press(screen, "Crear cuenta");
    await press(screen, "No me llegó");
    await press(screen, "Cambiar correo");
    await press(screen, "Enviar enlace");

    expect(api.correctRegistrationEmail).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(minuteNotice);
    expect(screen.queryByText(/sigue sirviendo/)).toBeNull();
    expect(screen.getByText("Podrás intentarlo en 1:00.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Enviar enlace" })).toBeDisabled();

    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "gil@example.com");
    await press(screen, "Enviar enlace");
    await waitFor(() => expect(screen.getByText("gil@example.com")).toBeOnTheScreen());

    // The corrected address waits from its own request.
    await press(screen, "No me llegó");
    expect(screen.getByRole("button", { name: "Reenviar en 1:00" })).toBeDisabled();
  });

  it("says neither to resend nor to correct that a link works once the hour's five are spent", async () => {
    const api = createApiMock();
    const log = createEmailRequestLog();
    for (let asked = 0; asked < 4; asked += 1) {
      await log.send("gilian@example.com", async () => undefined);
      jest.setSystemTime(Date.now() + 60_000);
    }
    const screen = await render(<AuthenticationFlow api={api} emailRequestLog={log} />);
    await fillForm(screen);
    await press(screen, "Crear cuenta");
    await press(screen, "No me llegó");

    expect(screen.getByRole("button", { name: "Reenviar en 56:00" })).toBeDisabled();
    expect(screen.getByText(severalNotice)).toBeOnTheScreen();
    await press(screen, "Cambiar correo");
    await press(screen, "Enviar enlace");
    expect(screen.getByRole("alert")).toHaveTextContent(severalNotice);
    expect(screen.queryByText(/sigue sirviendo/)).toBeNull();
    expect(api.correctRegistrationEmail).not.toHaveBeenCalled();
  });
});

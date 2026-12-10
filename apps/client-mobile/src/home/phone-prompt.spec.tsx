import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { resetPhonePrompt } from "./phone-prompt";

jest.setTimeout(30_000);

const profile = {
  id: "client-1",
  name: "Lucía Fernández",
  email: "lucia@example.com",
  phone: null as string | null,
  referralCode: "REF-LUCIA",
};

const openHome = async (phone: string | null, id = "client-1") => {
  const saved = jest.fn();
  let current = { ...profile, id, phone };
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () => jsonResponse(current),
    "PATCH /api/v1/clients/current": (init) => {
      const body = JSON.parse(String(init?.body)) as { name: string; phone: string };
      saved(body);
      current = { ...current, ...body };
      return jsonResponse(current);
    },
    "/api/v1/clients/current/subscription": () =>
      jsonResponse({ status: "none", subscription: null }),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(
    () => {
      expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    },
    { timeout: 10_000 },
  );
  return { saved, screen };
};

// Walkthrough 2 n.º 34 (design follow-up 254 § 1, option A): a Client
// registered before the phone rule is asked for a valid mobile in a sheet
// over Inicio; its X closes it until the app opens again.
describe("Asking for a missing or invalid phone", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    resetPhonePrompt();
  });

  it("asks for one when she has none and saves it", async () => {
    const { saved, screen } = await openHome(null);

    expect(await screen.findByText("Agrega tu celular")).toBeOnTheScreen();
    expect(
      screen.getByText(
        "El estudio te escribe por WhatsApp si cambia una clase o hay un aviso de tu plan.",
      ),
    ).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByTestId("phone-prompt-field"), "71234567");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => {
      expect(saved).toHaveBeenCalledWith({ name: "Lucía Fernández", phone: "+591 71234567" });
    });
    // C02h4 (`aviso-breve`): a compacto-600 line and no ×; it leaves on its own.
    expect(await screen.findByText("Celular guardado")).toHaveStyle({ fontSize: 14 });
    expect(screen.queryByRole("button", { name: "Cerrar aviso" })).toBeNull();
    expect(screen.queryByText("Agrega tu celular")).toBeNull();
    // It leaves after its 5 s.
    await waitFor(
      () => {
        expect(screen.queryByText("Celular guardado")).toBeNull();
      },
      { timeout: 7_000 },
    );
  });

  // E1 (redesign-coverage, CP-A-37 and 38): the sheet opens without an error;
  // the field says what is wrong once she saves or types.
  it("asks her to check a number that is not a valid mobile, without an error on opening", async () => {
    const { saved, screen } = await openHome("7000004");

    expect(await screen.findByText("Revisa tu celular")).toBeOnTheScreen();
    expect(screen.getByTestId("phone-prompt-field")).toHaveProp("value", "7000004");
    expect(screen.queryByText("Ese número no parece un celular de Bolivia.")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByText("Ese número no parece un celular de Bolivia.")).toBeOnTheScreen();
    expect(saved).not.toHaveBeenCalled();
  });

  it("stays away when the number is valid", async () => {
    const { screen } = await openHome("+591 70011001");

    expect(screen.queryByText("Agrega tu celular")).toBeNull();
    expect(screen.queryByText("Revisa tu celular")).toBeNull();
  });

  it("closes on the X for the rest of this app session", async () => {
    const { saved, screen } = await openHome(null);

    expect(screen.queryByText("Ahora no")).toBeNull();
    await fireEvent.press(await screen.findByRole("button", { name: "Cerrar" }));

    await waitFor(() => {
      expect(screen.queryByText("Agrega tu celular")).toBeNull();
    });
    expect(saved).not.toHaveBeenCalled();
  });

  it("asks again when another Client signs in on the same phone", async () => {
    const first = await openHome(null);
    await fireEvent.press(await first.screen.findByRole("button", { name: "Cerrar" }));
    await cleanup();
    clearMobileQueryCache();

    const { screen } = await openHome(null, "client-2");

    expect(await screen.findByText("Agrega tu celular")).toBeOnTheScreen();
  });
});

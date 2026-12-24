import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import type { ReactNode } from "react";

import { EditReferralCode, ReferralCodeWaitLine } from "./own-referral-code";
import { ShareableReferralCodeCard } from "./shareable-referral-code-card";

jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(async () => true) }));

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
    status,
  });

type Route = (init: RequestInit | undefined, url: URL) => Response;

const fetcherFor = (routes: Record<string, Route>) =>
  jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), "https://api.test");
    const route = routes[`${init?.method ?? "GET"} ${url.pathname}`];
    if (route === undefined) throw new Error(`unexpected ${url.pathname}`);
    return route(init, url);
  }) as unknown as typeof fetch;

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

const takenCodes = new Set(["SOFIA"]);
const availability: Route = (_init, url) => {
  const code = url.searchParams.get("code") ?? "";
  const status = code === "LUCIA" ? "current" : takenCodes.has(code) ? "in_use" : "available";
  return json({ code, status });
};

describe("own referral code (BKM-017)", () => {
  afterEach(async () => {
    await cleanup();
  });

  it("copies the code and tells the screen it was copied", async () => {
    const onCopied = jest.fn();
    const screen = await render(
      <ShareableReferralCodeCard
        code="LUCIA"
        fetcher={jest.fn().mockResolvedValue(new Response("{}", { status: 404 }))}
        onChanged={jest.fn()}
        onCopied={onCopied}
        onShare={jest.fn()}
      />,
      { wrapper },
    );

    expect(screen.getByText("LUCIA")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Copiar código" }));

    await waitFor(() => {
      expect(onCopied).toHaveBeenCalled();
    });
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith("LUCIA");
  });

  // Audit CH-01 (C16, E-F13): the hero is padded 20 20 12, tighter under «Editar código».
  it("pads the hero card 20 on top and sides and 12 at its foot", async () => {
    const screen = await render(
      <ShareableReferralCodeCard
        code="LUCIA"
        emphasis
        fetcher={jest.fn().mockResolvedValue(new Response("{}", { status: 404 }))}
        onChanged={jest.fn()}
        onCopied={jest.fn()}
        onShare={jest.fn()}
      />,
      { wrapper },
    );

    expect(screen.getByTestId("referral-code-card")).toHaveStyle({
      backgroundColor: "#DABDB8",
      paddingBottom: 4,
      paddingHorizontal: 20,
      paddingTop: 20,
    });
  });

  // Audit 2-179: the button was off with no reason when the check failed.
  it("says the check failed and checks again on request", async () => {
    let broken = true;
    const fetcher = fetcherFor({
      "GET /api/v1/referral-codes/current": () =>
        json({ referralCode: "LUCIA", editableFrom: null }),
      "GET /api/v1/referral-codes/availability": (init, url) =>
        broken ? json({}, 500) : availability(init, url),
    });
    const screen = await render(<EditReferralCode fetcher={fetcher} onChanged={jest.fn()} />, {
      wrapper,
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Editar código" }));
    await fireEvent.changeText(screen.getByLabelText("Tu nuevo código"), "nueva");

    expect(await screen.findByText("Revisa tu conexión e inténtalo de nuevo.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Guardar código" })).toBeDisabled();

    broken = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Disponible")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Guardar código" })).toBeEnabled();
  });

  it("says the check failed while the phone is offline", async () => {
    const fetcher = fetcherFor({
      "GET /api/v1/referral-codes/current": () =>
        json({ referralCode: "LUCIA", editableFrom: null }),
      "GET /api/v1/referral-codes/availability": availability,
    });
    const screen = await render(<EditReferralCode fetcher={fetcher} onChanged={jest.fn()} />, {
      wrapper,
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Editar código" }));
    await act(async () => onlineManager.setOnline(false));
    await fireEvent.changeText(screen.getByLabelText("Tu nuevo código"), "nueva");

    expect(await screen.findByText("Revisa tu conexión e inténtalo de nuevo.")).toBeOnTheScreen();
    await act(async () => onlineManager.setOnline(true));
    expect(await screen.findByText("Disponible")).toBeOnTheScreen();
  });

  it("checks the new code live, confirms that the old one stops working, and saves it", async () => {
    jest.useFakeTimers();
    const onChanged = jest.fn();
    const saved: unknown[] = [];
    const fetcher = fetcherFor({
      "GET /api/v1/referral-codes/current": () =>
        json({ referralCode: "LUCIA", editableFrom: null }),
      "GET /api/v1/referral-codes/availability": availability,
      "PUT /api/v1/referral-codes/current": (init) => {
        saved.push(JSON.parse(String(init?.body)));
        return json({ referralCode: "LU-PILATES", editableFrom: "2026-12-03T12:00:00.000Z" });
      },
    });
    const screen = await render(<EditReferralCode fetcher={fetcher} onChanged={onChanged} />, {
      wrapper,
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Editar código" }));
    // Design principles §2 (E-F14, C16c): 12/16/34, the X and no «Cancelar».
    expect(screen.getByTestId("referral-code-sheet")).toHaveStyle({
      paddingBottom: 34,
      paddingHorizontal: 16,
      paddingTop: 12,
    });
    expect(screen.queryByText("Cancelar")).toBeNull();
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Guardar código" })).toHaveStyle({ minHeight: 52 });
    expect(screen.getByTestId("sheet-grabber")).toHaveStyle({ backgroundColor: "#D8C9BB" });
    const field = screen.getByLabelText("Tu nuevo código");
    await fireEvent.changeText(field, "sofia");
    await act(async () => {
      jest.advanceTimersByTime(400);
    });
    // 1-91 (C16d, follow-up 335): the error and the field in red.
    expect(await screen.findByText("Ya está en uso")).toHaveStyle({ color: "#A04640" });
    expect(field).toHaveStyle({ borderColor: "#A04640" });
    expect(screen.getByRole("button", { name: "Guardar código" })).toBeDisabled();

    await fireEvent.changeText(field, "lu pilates");
    expect(field.props.value).toBe("LUPILATES");
    await fireEvent.changeText(field, "lu-pilates");
    await act(async () => {
      jest.advanceTimersByTime(400);
    });
    expect(await screen.findByText("Disponible")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Guardar código" }));

    expect(
      screen.getByText("LUCIA dejará de funcionar. Tus invitadas siguen contando."),
    ).toBeOnTheScreen();
    expect(screen.getByTestId("referral-code-confirm-sheet")).toHaveStyle({ paddingTop: 12 });
    expect(screen.queryByText("Volver")).toBeNull();
    expect(screen.getByTestId("sheet-grabber")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cambiar código" })).toHaveStyle({ minHeight: 52 });
    await fireEvent.press(screen.getByRole("button", { name: "Cambiar código" }));

    await waitFor(() => {
      expect(onChanged).toHaveBeenCalledWith("LU-PILATES");
    });
    expect(saved).toEqual([{ referralCode: "LU-PILATES" }]);
    jest.useRealTimers();
  });

  // E45: on the staff app the people who register with the code are «clientas».
  it("names the people who registered as «clientas» on the staff app", async () => {
    jest.useFakeTimers();
    const fetcher = fetcherFor({
      "GET /api/v1/referral-codes/current": () =>
        json({ referralCode: "DANIELA", editableFrom: null }),
      "GET /api/v1/referral-codes/availability": availability,
    });
    const screen = await render(
      <EditReferralCode fetcher={fetcher} invitees="clientas" onChanged={jest.fn()} />,
      { wrapper },
    );

    await fireEvent.press(await screen.findByRole("button", { name: "Editar código" }));
    await fireEvent.changeText(screen.getByLabelText("Tu nuevo código"), "dani-pilates");
    await act(async () => {
      jest.advanceTimersByTime(400);
    });
    expect(await screen.findByText("Disponible")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Guardar código" }));
    expect(
      await screen.findByText(
        "DANIELA dejará de funcionar. Tus clientas registradas siguen contigo.",
      ),
    ).toBeOnTheScreen();
    jest.useRealTimers();
  });

  it("says when she can change it again inside the 30 days", async () => {
    jest.useFakeTimers({ now: new Date("2026-11-03T12:00:00.000Z") });
    const fetcher = fetcherFor({
      "GET /api/v1/referral-codes/current": () =>
        json({ referralCode: "LUCIA", editableFrom: "2026-12-03T12:00:00.000Z" }),
    });
    const screen = await render(<EditReferralCode fetcher={fetcher} onChanged={jest.fn()} />, {
      wrapper,
    });

    expect(await screen.findByText("Podrás cambiarlo de nuevo el jue 3 dic")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Editar código" })).toBeNull();
    jest.useRealTimers();
  });

  const iconAndLine = (fetcher: typeof fetch) => (
    <>
      <EditReferralCode fetcher={fetcher} look="icon" onChanged={jest.fn()} />
      <ReferralCodeWaitLine fetcher={fetcher} />
    </>
  );

  // Follow-up 356: the client's card sets «Editar» beside the code and the day under the card.
  it("draws «Editar» with a pencil, and the wait line apart from it", async () => {
    const editable = fetcherFor({
      "GET /api/v1/referral-codes/current": () =>
        json({ referralCode: "LUCIA", editableFrom: null }),
    });
    const screen = await render(iconAndLine(editable), { wrapper });

    const edit = await screen.findByRole("button", { name: "Editar código" });
    expect(edit).toHaveStyle({ minHeight: 44 });
    expect(within(edit).getByText("Editar")).toBeOnTheScreen();
    expect(
      within(edit).getByTestId("glyph-pencil", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Podrás cambiarlo/)).toBeNull();
    await fireEvent.press(edit);
    expect(await screen.findByText("Editar tu código")).toBeOnTheScreen();
  });

  it("leaves only the day it can change again, once, inside the 30 days", async () => {
    jest.useFakeTimers({ now: new Date("2026-12-24T12:00:00.000Z") });
    const waiting = fetcherFor({
      "GET /api/v1/referral-codes/current": () =>
        json({ referralCode: "LUCIA", editableFrom: "2027-01-23T12:00:00.000Z" }),
    });
    const screen = await render(iconAndLine(waiting), { wrapper });
    expect(await screen.findAllByText("Podrás cambiarlo de nuevo el sáb 23 ene")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Editar código" })).toBeNull();
    jest.useRealTimers();
  });

  it.each([
    ["referral_code_in_use", 409, "Ya está en uso"],
    ["referral_code_change_too_soon", 409, "Solo puedes cambiarlo una vez cada 30 días"],
    ["unexpected_error", 500, "No pudimos guardar tu código. Intenta de nuevo."],
  ])("shows the server's answer %s on saving", async (code, status, line) => {
    const fetcher = fetcherFor({
      "GET /api/v1/referral-codes/current": () =>
        json({ referralCode: "LUCIA", editableFrom: null }),
      "GET /api/v1/referral-codes/availability": availability,
      "PUT /api/v1/referral-codes/current": () => json({ code, status }, status),
    });
    const onChanged = jest.fn();
    const screen = await render(<EditReferralCode fetcher={fetcher} onChanged={onChanged} />, {
      wrapper,
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Editar código" }));
    await fireEvent.changeText(screen.getByLabelText("Tu nuevo código"), "LUPI");
    expect(await screen.findByText("Disponible", {}, { timeout: 2000 })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Guardar código" }));
    await fireEvent.press(screen.getByRole("button", { name: "Cambiar código" }));

    expect(await screen.findByText(line)).toBeOnTheScreen();
    expect(onChanged).not.toHaveBeenCalled();
  });

  // E-F14e, E-F14f: on staff the rule under the field goes when the error says
  // it; C16c4 (client) keeps the half the error does not say.
  it.each([
    ["amigas", "Puedes cambiarlo una vez cada 30 días."],
    ["clientas", null],
  ] as const)(
    "keeps the other half of the rule under a malformed code (%s)",
    async (invitees, kept) => {
      const fetcher = fetcherFor({
        "GET /api/v1/referral-codes/current": () =>
          json({ referralCode: "LUCIA", editableFrom: null }),
        "GET /api/v1/referral-codes/availability": availability,
      });
      const screen = await render(
        <EditReferralCode fetcher={fetcher} invitees={invitees} onChanged={jest.fn()} />,
        { wrapper },
      );

      await fireEvent.press(await screen.findByRole("button", { name: "Editar código" }));
      await fireEvent.changeText(screen.getByLabelText("Tu nuevo código"), "DA");

      expect(
        await screen.findByText("Usa de 3 a 20 letras, números o guiones", {}, { timeout: 2000 }),
      ).toBeOnTheScreen();
      expect(screen.queryByText(/Usa de 3 a 20 letras, números o guiones\. Puedes/)).toBeNull();
      if (kept === null) {
        expect(screen.queryByText(/cada 30 días\./)).toBeNull();
      } else {
        expect(screen.getByText(kept)).toBeOnTheScreen();
      }
    },
  );

  // C16c5: the client's «too soon» keeps the format half of the rule.
  it("keeps the format half under the client's too soon answer", async () => {
    const fetcher = fetcherFor({
      "GET /api/v1/referral-codes/current": () =>
        json({ referralCode: "LUCIA", editableFrom: null }),
      "GET /api/v1/referral-codes/availability": availability,
      "PUT /api/v1/referral-codes/current": () =>
        json({ code: "referral_code_change_too_soon", status: 409 }, 409),
    });
    const screen = await render(<EditReferralCode fetcher={fetcher} onChanged={jest.fn()} />, {
      wrapper,
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Editar código" }));
    await fireEvent.changeText(screen.getByLabelText("Tu nuevo código"), "LUPI");
    expect(await screen.findByText("Disponible", {}, { timeout: 2000 })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Guardar código" }));
    await fireEvent.press(screen.getByRole("button", { name: "Cambiar código" }));

    expect(await screen.findByText("Solo puedes cambiarlo una vez cada 30 días")).toBeOnTheScreen();
    expect(screen.getByText("Usa de 3 a 20 letras, números o guiones.")).toBeOnTheScreen();
  });
});

import { within, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, textVariants } from "@pilates/mobile-core";

import App from "../../App";
import { assistantRoutes, openClientSearch } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const centroToday = "/api/v1/cash-closes/today?branchId=branch-centro";
const today = {
  branchId: "branch-centro",
  businessDate: "2026-10-23",
  expectedCentavos: 52_000,
  cashPaymentCount: 3,
  close: null,
};
const close = {
  id: "close-1",
  branchId: "branch-centro",
  businessDate: "2026-10-23",
  expectedCentavos: 52_000,
  cashPaymentCount: 3,
  countedCentavos: 51_000,
  differenceCentavos: -1_000,
  note: "Faltó cambio",
  closedAt: "2026-10-23T23:05:00.000Z",
  closedByName: "Camila Rojas",
};

async function openCashClose(routes: Parameters<typeof routeFetcher>[0]) {
  const screen = await openClientSearch(routes);
  await fireEvent.press(screen.getByTestId("tab-cash"));
  await waitFor(() => {
    expect(screen.getByText("¿Cuánto efectivo hay en la caja?")).toBeOnTheScreen();
  });
  return screen;
}

describe("Cerrar caja (S25)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // Decision 3.5 (E-S05, S05a, S05b, S06, S07): the Assistant counts blind.
  it("counts blind, records the close once, then shows what was expected", async () => {
    const posted: { body: unknown; key: string | null }[] = [];
    const screen = await openCashClose({
      ...assistantRoutes(),
      [centroToday]: () => jsonResponse({ ...today, blindCount: true }),
      "POST /api/v1/cash-closes": (init) => {
        posted.push({
          body: JSON.parse(String(init?.body)),
          key: new Headers(init?.headers).get("idempotency-key"),
        });
        return jsonResponse(close, 201);
      },
    });

    // Follow-up 285 (board E-S05): the count is typed as the figure it is,
    // in cifra-grande; Lora has no italic, so its empty «0» stays upright.
    expect(screen.getByLabelText("¿Cuánto efectivo hay en la caja?")).toHaveStyle({
      fontFamily: textVariants["cifra-grande"].fontFamily,
      fontSize: textVariants["cifra-grande"].fontSize,
    });
    expect(screen.queryByText(/Cuenta los billetes/)).toBeNull();
    expect(screen.queryByText(/ventas? en efectivo hoy/)).toBeNull();
    expect(screen.queryByText(/Te pediremos confirmar/)).toBeNull();
    expect(screen.getByText("Viernes 23 de octubre · Centro")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^Volver/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Cerrar caja" })).toBeDisabled();
    // E-S05a: «Nota (opcional)» is there before she types.
    expect(screen.getByLabelText("Nota (opcional)")).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText("¿Cuánto efectivo hay en la caja?"), "510");
    expect(screen.queryByLabelText(/^Esperado/)).toBeNull();
    expect(screen.queryByLabelText(/^Diferencia/)).toBeNull();
    expect(screen.queryByText(/^(Falta|Sobra|Cuadra)/)).toBeNull();
    await fireEvent.changeText(screen.getByLabelText("Nota (opcional)"), "Faltó cambio");

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar caja" }));
    await waitFor(() => expect(screen.getByText("¿Cerrar la caja de hoy?")).toBeOnTheScreen());
    // E-S06: the sheet says the count, never the difference.
    expect(screen.getByText("Contaste Bs 510 en Centro. No se puede deshacer.")).toBeOnTheScreen();
    expect(posted).toEqual([]);
    await fireEvent.press(screen.getByTestId("cash-close-confirm"));

    await waitFor(() => {
      expect(screen.getByLabelText("Caja cerrada")).toBeOnTheScreen();
    });
    // Board E-S07: the check on a 56 pt rosa 100 disc inside the white resultado card.
    expect(screen.getByTestId("cash-close-result")).toHaveStyle({
      backgroundColor: "transparent",
      borderRadius: 0,
    });
    expect(
      within(screen.getByTestId("cash-close-result")).getByTestId("state-screen-disc", {
        includeHiddenElements: true,
      }),
    ).toHaveStyle({ backgroundColor: "#EFE1DD", height: 56, width: 56 });
    expect(posted).toEqual([
      {
        body: {
          branchId: "branch-centro",
          countedCentavos: 51_000,
          expectedCentavos: 52_000,
          note: "Faltó cambio",
        },
        key: expect.any(String) as string,
      },
    ]);
    expect(screen.getByText("Faltan Bs 10")).toBeOnTheScreen();
    expect(screen.getByText("Esperado")).toBeOnTheScreen();
    expect(screen.getByText("Bs 520")).toBeOnTheScreen();
    expect(screen.getByText("Contaste")).toBeOnTheScreen();
    expect(screen.getByText("Bs 510")).toBeOnTheScreen();
    expect(screen.getByText("Faltó cambio")).toBeOnTheScreen();
    expect(screen.getByText("La cerró Camila Rojas a las 19:05.")).toBeOnTheScreen();
    // E-S07: no button after the close.
    expect(screen.queryByTestId("cash-close-done")).toBeNull();
    expect(screen.queryByRole("button", { name: "Ir a Clientas" })).toBeNull();
  });

  // E-S08a: a count that is not blind shows the expected cash once she has counted.
  it("shows the expected cash and the live difference when the count is not blind", async () => {
    const screen = await openCashClose({
      ...assistantRoutes(),
      [centroToday]: () => jsonResponse({ ...today, blindCount: false }),
    });

    expect(screen.queryByLabelText(/^Esperado según los pagos/)).toBeNull();
    expect(screen.queryByLabelText(/^Diferencia/)).toBeNull();
    expect(screen.getByLabelText("Nota (opcional)")).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText("¿Cuánto efectivo hay en la caja?"), "520");
    expect(screen.getByLabelText("Esperado según los pagos, Bs 520")).toBeOnTheScreen();
    expect(screen.getByLabelText("Diferencia · Bs 0 · Cuadra")).toBeOnTheScreen();
    expect(screen.getByText("Cuadra")).toHaveStyle({ color: "#4A4A4A" });
    await fireEvent.changeText(screen.getByLabelText("¿Cuánto efectivo hay en la caja?"), "525,50");
    expect(screen.getByLabelText("Diferencia · +Bs 5,50 · Sobra efectivo")).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText("¿Cuánto efectivo hay en la caja?"), "510");
    expect(screen.getByLabelText("Diferencia · −Bs 10 · Falta efectivo")).toBeOnTheScreen();
    expect(screen.getByText("Falta Bs 10")).toBeOnTheScreen();
  });

  // OQ-14 (a): a blind count never says there was no cash today.
  it("asks for the blind count on a day without cash payments too", async () => {
    const screen = await openCashClose({
      ...assistantRoutes(),
      [centroToday]: () =>
        jsonResponse({ ...today, expectedCentavos: 0, cashPaymentCount: 0, blindCount: true }),
    });

    expect(screen.queryByText("Hoy no hubo pagos en efectivo")).toBeNull();
    expect(screen.queryByRole("button", { name: "No hay efectivo" })).toBeNull();
  });

  it("names the voided cash sales still in the drawer on their own line (FIX-004)", async () => {
    const screen = await openCashClose({
      ...assistantRoutes(),
      [centroToday]: () => jsonResponse({ ...today, voidedCashCentavos: 29_000 }),
    });

    await fireEvent.changeText(screen.getByLabelText("¿Cuánto efectivo hay en la caja?"), "520");
    expect(screen.getByLabelText("Esperado según los pagos, Bs 520")).toBeOnTheScreen();
    expect(screen.getByLabelText("Ventas anuladas (efectivo en caja), Bs 290")).toBeOnTheScreen();
  });

  it("shows no voided line when nothing was voided", async () => {
    const screen = await openCashClose({
      ...assistantRoutes(),
      [centroToday]: () => jsonResponse({ ...today, voidedCashCentavos: 0 }),
    });

    await fireEvent.changeText(screen.getByLabelText("¿Cuánto efectivo hay en la caja?"), "520");
    expect(screen.getByLabelText("Esperado según los pagos, Bs 520")).toBeOnTheScreen();
    expect(screen.queryByText(/Ventas anuladas/)).toBeNull();
  });

  it("opens on the closed state when today is already closed", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      [centroToday]: () => jsonResponse({ ...today, close }),
    });
    await fireEvent.press(screen.getByTestId("tab-cash"));

    await waitFor(() => {
      expect(screen.getByLabelText("Caja cerrada")).toBeOnTheScreen();
    });
    expect(screen.queryByLabelText("¿Cuánto efectivo hay en la caja?")).toBeNull();
  });

  it("says when someone else closed the day meanwhile and shows that close", async () => {
    let closed = false;
    const screen = await openCashClose({
      ...assistantRoutes(),
      [centroToday]: () => jsonResponse(closed ? { ...today, close } : today),
      "POST /api/v1/cash-closes": () => {
        closed = true;
        return jsonResponse({ code: "cash_close_already_recorded", status: 409 }, 409);
      },
    });

    await fireEvent.changeText(screen.getByLabelText("¿Cuánto efectivo hay en la caja?"), "520");
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar caja" }));
    await fireEvent.press(await screen.findByTestId("cash-close-confirm"));

    await waitFor(() => {
      expect(screen.getByText("La caja de hoy ya se cerró en esta sucursal.")).toBeOnTheScreen();
    });
    await waitFor(() => {
      expect(screen.getByLabelText("Caja cerrada")).toBeOnTheScreen();
    });
  });

  it("closes the sheet and says so when the close fails", async () => {
    const screen = await openCashClose({
      ...assistantRoutes(),
      [centroToday]: () => jsonResponse(today),
      "POST /api/v1/cash-closes": () => jsonResponse({ code: "boom", status: 500 }, 500),
    });

    await fireEvent.changeText(screen.getByLabelText("¿Cuánto efectivo hay en la caja?"), "520");
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar caja" }));
    await fireEvent.press(await screen.findByTestId("cash-close-confirm"));

    await waitFor(() =>
      expect(
        screen.getByLabelText("No pudimos cerrar la caja. Inténtalo de nuevo."),
      ).toBeOnTheScreen(),
    );
    expect(screen.queryByTestId("cash-close-confirm")).toBeNull();
    // E-S07a: the ruled kit aviso, its words in cuerpo ink.
    expect(screen.getByText("No pudimos cerrar la caja. Inténtalo de nuevo.")).toHaveStyle({
      color: "#4A4A4A",
      fontSize: 16,
    });
    expect(screen.queryByLabelText("Caja cerrada")).toBeNull();
  });

  it("keeps the button off for a count it cannot read", async () => {
    const screen = await openCashClose({
      ...assistantRoutes(),
      [centroToday]: () => jsonResponse(today),
    });

    await fireEvent.changeText(screen.getByLabelText("¿Cuánto efectivo hay en la caja?"), "12,345");
    expect(screen.getByRole("button", { name: "Cerrar caja" })).toBeDisabled();
    expect(screen.queryByLabelText(/^Diferencia ·/)).toBeNull();
  });

  // E-S05, S05a, S05b, E-S05T, E-S08a: the count field is 64 pt high with a 20 pt inset.
  it("draws the count field at the boards' height", async () => {
    const screen = await openCashClose({
      ...assistantRoutes(),
      [centroToday]: () => jsonResponse(today),
    });

    expect(screen.getByTestId("cash-close-amount")).toHaveStyle({
      height: 64,
      paddingHorizontal: 20,
    });
    // E-S05b: a typed count takes the 2 pt Plomo outline.
    await fireEvent.changeText(screen.getByLabelText("¿Cuánto efectivo hay en la caja?"), "850");
    expect(screen.getByTestId("cash-close-amount")).toHaveStyle({
      borderColor: "#4A4A4A",
      borderWidth: 2,
    });
  });

  // FIX-083 (Cerrar caja pick C): a day without cash closes in zero, calmly.
  it("offers to close in zero on a day without cash payments", async () => {
    const posted: unknown[] = [];
    const screen = await openClientSearch({
      ...assistantRoutes(),
      [centroToday]: () => jsonResponse({ ...today, expectedCentavos: 0, cashPaymentCount: 0 }),
      "POST /api/v1/cash-closes": (init) => {
        posted.push(JSON.parse(String(init?.body)));
        return jsonResponse({ ...close, expectedCentavos: 0, countedCentavos: 0 }, 201);
      },
    });
    await fireEvent.press(screen.getByTestId("tab-cash"));

    await waitFor(() => {
      expect(screen.getByText("Hoy no hubo pagos en efectivo")).toBeOnTheScreen();
    });
    expect(screen.queryByLabelText("¿Cuánto efectivo hay en la caja?")).toBeNull();
    // Redesign E-S04 (rule 27): the actions follow the card, inside the page.
    expect(
      within(screen.getByTestId("cash-close-actions")).getByRole("button", {
        name: "Cerrar caja sin efectivo",
      }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar caja sin efectivo" }));
    // E-S06a: the zero close asks once more.
    expect(
      await screen.findByText("Cerrarás la caja de Centro en Bs 0,00. No se puede deshacer."),
    ).toBeOnTheScreen();
    await fireEvent.press(await screen.findByTestId("cash-close-confirm"));

    await waitFor(() => expect(screen.getByLabelText("Caja cerrada")).toBeOnTheScreen());
    expect(posted).toEqual([
      { branchId: "branch-centro", countedCentavos: 0, expectedCentavos: 0, note: null },
    ]);
  });

  it("still lets her count cash on a day without cash payments", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      [centroToday]: () => jsonResponse({ ...today, expectedCentavos: 0, cashPaymentCount: 0 }),
    });
    await fireEvent.press(screen.getByTestId("tab-cash"));
    await fireEvent.press(
      await screen.findByRole("button", { name: "Sí hay efectivo en la caja" }),
    );

    await waitFor(() =>
      expect(screen.getByLabelText("¿Cuánto efectivo hay en la caja?")).toBeOnTheScreen(),
    );
    await fireEvent.changeText(screen.getByLabelText("¿Cuánto efectivo hay en la caja?"), "50");
    expect(screen.getByLabelText("Diferencia · +Bs 50 · Sobra efectivo")).toBeOnTheScreen();
  });

  // E34 (owner, 2026-12-02, pick A): «Sí hay efectivo» is no longer one way.
  it("brings her back to closing at zero with «No hay efectivo»", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      [centroToday]: () => jsonResponse({ ...today, expectedCentavos: 0, cashPaymentCount: 0 }),
    });
    await fireEvent.press(screen.getByTestId("tab-cash"));
    await fireEvent.press(
      await screen.findByRole("button", { name: "Sí hay efectivo en la caja" }),
    );
    // 337d (E-S05k): the board's outlined button for a secondary action.
    expect(await screen.findByRole("button", { name: "No hay efectivo" })).toHaveStyle({
      borderWidth: 1.5,
      minHeight: 52,
    });
    await fireEvent.press(screen.getByRole("button", { name: "No hay efectivo" }));

    expect(await screen.findByText("Hoy no hubo pagos en efectivo")).toBeOnTheScreen();
    expect(screen.queryByLabelText("¿Cuánto efectivo hay en la caja?")).toBeNull();
    expect(screen.getByRole("button", { name: "Cerrar caja sin efectivo" })).toBeOnTheScreen();
  });

  it("offers no way to zero on a day with cash payments", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      [centroToday]: () => jsonResponse(today),
    });
    await fireEvent.press(screen.getByTestId("tab-cash"));

    await waitFor(() =>
      expect(screen.getByLabelText("¿Cuánto efectivo hay en la caja?")).toBeOnTheScreen(),
    );
    expect(screen.queryByRole("button", { name: "No hay efectivo" })).toBeNull();
  });

  it("lets the Administrator close any Branch from Pagos pendientes", async () => {
    const requested: string[] = [];
    const routes = {
      "/api/v1/staff-members/current": () =>
        jsonResponse({
          id: "staff-5",
          name: "Paola Mendoza",
          email: "paola.mendoza@example.com",
          phone: null,
          role: "administrator",
          branches: [],
        }),
      "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
      "/api/v1/administrator/payments/pending": () => jsonResponse([]),
      "/api/v1/branches": () =>
        jsonResponse([
          { id: "branch-centro", name: "Centro", address: "Calle Ayacucho 245" },
          { id: "branch-urubo", name: "Urubó", address: "Condominio Los Tajibos" },
        ]),
      "/api/v1/cash-closes/today": (init?: RequestInit) => {
        void init;
        return jsonResponse(today);
      },
    };
    const fetcher = routeFetcher(routes);
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
    await waitFor(() => {
      expect(screen.getByTestId("cash-close-entry")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByTestId("cash-close-entry"));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Urubó" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Urubó" }));

    await waitFor(() => {
      for (const [input] of fetcher.mock.calls as [string][]) {
        if (input.startsWith("/api/v1/cash-closes/today")) requested.push(input);
      }
      expect(requested).toContain("/api/v1/cash-closes/today?branchId=branch-urubo");
    });
    // E-S08a, E-S08b: the chips name the Branch, so the subtitle is the date alone.
    expect(await screen.findByText("Viernes 23 de octubre")).toBeOnTheScreen();
  });

  it("keeps the cash close usable when a profile refetch fails over cached data", async () => {
    let profileDown = false;
    const routes = assistantRoutes();
    const profile = routes["/api/v1/staff-members/current"];
    const screen = await openCashClose({
      ...routes,
      "/api/v1/staff-members/current": () => {
        if (profileDown) throw new TypeError("Network request failed");
        return profile();
      },
      [centroToday]: () => jsonResponse(today),
    });

    await fireEvent.press(screen.getByTestId("tab-clients"));
    profileDown = true;
    await fireEvent.press(await screen.findByTestId("tab-cash"));

    expect(await screen.findByText("¿Cuánto efectivo hay en la caja?")).toBeOnTheScreen();
    expect(screen.queryByText("No pudimos cargar la caja de hoy.")).toBeNull();
  });

  it("shows the query failure when the Branch list cannot load, not an endless spinner", async () => {
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            "/api/v1/staff-members/current": () =>
              jsonResponse({
                id: "staff-5",
                name: "Paola Mendoza",
                email: "paola.mendoza@example.com",
                phone: null,
                role: "administrator",
                branches: [],
              }),
            "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
            "/api/v1/administrator/payments/pending": () => jsonResponse([]),
            "/api/v1/branches": () => {
              throw new TypeError("Network request failed");
            },
          }),
          "administrator",
        )}
      />,
    );
    await waitFor(() => {
      expect(screen.getByTestId("cash-close-entry")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByTestId("cash-close-entry"));

    await waitFor(() => {
      expect(screen.getByText("No pudimos cargar la caja de hoy.")).toBeOnTheScreen();
    });
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
    expect(screen.queryByText("Cargando la caja de hoy")).toBeNull();
  });
});

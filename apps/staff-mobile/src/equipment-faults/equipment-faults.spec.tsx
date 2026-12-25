import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { assistant, assistantRoutes, from, session, until } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import {
  balonesFault,
  faultsApi,
  reformerFault,
  resolvedFault,
  withFaults,
  writtenOffFault,
} from "./equipment-faults-test-support";

jest.setTimeout(20_000);

const coordinator = { ...assistant, id: "staff-9", name: "Carolina Rivas", role: "coordinator" };
const daySessions = `/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`;

async function openHorario(faults: Parameters<typeof faultsApi>[0]) {
  const api = faultsApi(faults);
  const fetcher = withFaults(
    routeFetcher({
      ...assistantRoutes(),
      "/api/v1/staff-members/current": () => jsonResponse(coordinator),
      "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
      [daySessions]: () => jsonResponse([session]),
    }),
    api,
  );
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "coordinator")} />);
  await fireEvent.press(await screen.findByTestId("tab-schedule"));
  await screen.findByTestId("schedule-session-session-1");
  return { api, screen };
}

const openFaults = async (faults: Parameters<typeof faultsApi>[0]) => {
  const opened = await openHorario(faults);
  await fireEvent.press(await opened.screen.findByRole("button", { name: /^Fallas de equipos/ }));
  await opened.screen.findByTestId("equipment-faults");
  return opened;
};

// Owner, 2026-11-28 (placement A, E-H03, E-H06–E-H11): the Coordinator sees
// the open equipment faults from Horario and marks them resolved.
describe("Fallas de equipos for the Coordinator", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("counts the open faults on Horario's row under «Cancelar una clase» (E-H03)", async () => {
    const { screen } = await openHorario({
      "branch-centro": { open: [reformerFault, balonesFault], resolved: [] },
    });

    const row = await screen.findByRole("button", { name: "Fallas de equipos, 2 abiertas" });
    expect(row).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cancelar una clase" })).toBeOnTheScreen();
  });

  it("shows the row without a number when nothing is open", async () => {
    const { screen } = await openHorario({ "branch-centro": { open: [], resolved: [] } });

    expect(await screen.findByRole("button", { name: "Fallas de equipos" })).toBeOnTheScreen();
  });

  it("lists the open faults with what was written and who reported it (E-H06)", async () => {
    const { screen } = await openFaults({
      "branch-centro": { open: [reformerFault, balonesFault], resolved: [] },
    });

    expect(screen.getByRole("tab", { name: "Abiertas · 2" })).toBeOnTheScreen();
    const reformer = within(screen.getByTestId("fault-issue-reformer"));
    expect(reformer.getByText("Reformer 2")).toBeOnTheScreen();
    expect(reformer.getByText(reformerFault.description)).toBeOnTheScreen();
    expect(reformer.getByText("Reportó Daniela Ortiz")).toBeOnTheScreen();
    expect(reformer.getByText("Fuera de servicio")).toBeOnTheScreen();
    const balones = within(screen.getByTestId("fault-issue-balones"));
    expect(balones.getByText("Balones · 1 dañado")).toBeOnTheScreen();
    expect(balones.queryByText("Fuera de servicio")).toBeNull();
  });

  it("opens a fault and marks it resolved, back on the list with the notice (E-H07–E-H09)", async () => {
    const { api, screen } = await openFaults({
      "branch-centro": { open: [reformerFault, balonesFault], resolved: [] },
    });

    await fireEvent.press(screen.getByTestId("fault-issue-reformer"));
    expect(await screen.findByText("Falla abierta · Centro")).toBeOnTheScreen();
    // Redesign E-H07: «Fuera de servicio» alone, and no «Sucursal» fact (the subtitle names it).
    expect(
      screen.queryByText(
        "La instructora avisó que no se puede usar. No cuenta como disponible hasta que marques resuelta la falla.",
      ),
    ).toBeNull();
    expect(screen.getAllByTestId("fault-fact")).toHaveLength(2);
    // Audit SF-10 (E-H07 aviso): «Fuera de servicio» between two rosa 400 lines.
    expect(screen.getByTestId("fault-out-of-service")).toHaveStyle({
      backgroundColor: "transparent",
      borderBottomColor: "#C8A09D",
      borderTopColor: "#C8A09D",
    });
    // 344u: one line between it and what the trainer wrote.
    expect(screen.getByTestId("fault-description")).toHaveStyle({
      borderTopWidth: 0,
      marginTop: -10,
    });
    expect(screen.getByText("Lo que escribió")).toBeOnTheScreen();
    expect(screen.getByText("Daniela Ortiz")).toBeOnTheScreen();
    // Audit SD-06 (E-D38 datos): each fact on its own row, the label in
    // compacto, the value in compacto-600, full lines between them.
    expect(screen.getByText("Reportó")).toHaveStyle({
      fontFamily: "FiraSans_400Regular",
      fontSize: 14,
    });
    expect(screen.getByText("Daniela Ortiz")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 14,
    });
    expect(screen.getAllByTestId("fault-fact")[0]).toHaveStyle({ paddingVertical: 12 });
    expect(screen.getAllByTestId("fault-fact-divider")).toHaveLength(1);
    expect(screen.getAllByTestId("fault-fact-divider")[0]).not.toHaveStyle({
      marginHorizontal: 14,
    });

    // Redesign E-H07 (rules 1 and 27): back to the list by name; the actions end the content.
    expect(screen.getByRole("button", { name: "Volver a Fallas de equipos" })).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("fault-actions")).getByRole("button", { name: "Marcar resuelta" }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Marcar resuelta" }));
    expect(await screen.findByText("¿Marcar resuelta la falla del Reformer 2?")).toBeOnTheScreen();
    // Redesign E-H08: one line, and the X instead of «No, volver».
    expect(screen.getByText("El Reformer 2 vuelve a estar disponible.")).toBeOnTheScreen();
    expect(screen.queryByText("La falla queda en Resueltas, con tu nombre.")).toBeNull();
    expect(screen.queryByRole("button", { name: "No, volver" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Sí, marcar resuelta" }));

    expect(await screen.findByText("Marcamos resuelta la falla del Reformer 2.")).toBeOnTheScreen();
    expect(api.resolved).toEqual(["issue-reformer"]);
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Abiertas · 1" })).toBeOnTheScreen(),
    );
    expect(screen.queryByTestId("fault-issue-reformer")).toBeNull();
  });

  // Audit 2-156: trying again can never work, so the list comes back without it.
  it("goes back to the list when somebody else resolved it first", async () => {
    const { api, screen } = await openFaults({
      "branch-centro": { open: [reformerFault, balonesFault], resolved: [] },
    });
    await fireEvent.press(await screen.findByTestId("fault-issue-reformer"));
    await fireEvent.press(await screen.findByRole("button", { name: "Marcar resuelta" }));
    api.handle("/api/v1/administrator/equipment-issues/issue-reformer/resolve", { method: "POST" });
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, marcar resuelta" }));

    await waitFor(() => expect(screen.queryByTestId("fault-issue-reformer")).toBeNull());
    expect(screen.getByTestId("fault-issue-balones")).toBeOnTheScreen();
    expect(await screen.findByText("Esta falla ya estaba resuelta.")).toBeOnTheScreen();
    expect(screen.queryByText(/^Marcamos resuelta/)).toBeNull();
    expect(screen.queryByTestId("fault-resolve-failure")).toBeNull();
  });

  it("draws a failed resolve as the ruled kit aviso with ink words (E-D38b)", async () => {
    const api = faultsApi({ "branch-centro": { open: [reformerFault], resolved: [] } });
    const routes = withFaults(
      routeFetcher({
        ...assistantRoutes(),
        "/api/v1/staff-members/current": () => jsonResponse(coordinator),
        "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
        [daySessions]: () => jsonResponse([session]),
      }),
      api,
    );
    const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) =>
      String(input).endsWith("/resolve")
        ? jsonResponse({ code: "boom", status: 500 }, 500)
        : routes(input, init)) as typeof globalThis.fetch;
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "coordinator")} />);
    await fireEvent.press(await screen.findByTestId("tab-schedule"));
    await fireEvent.press(await screen.findByRole("button", { name: /^Fallas de equipos/ }));
    await fireEvent.press(await screen.findByTestId("fault-issue-reformer"));
    await fireEvent.press(await screen.findByRole("button", { name: "Marcar resuelta" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, marcar resuelta" }));

    const notice = await screen.findByTestId("fault-resolve-failure");
    expect(notice).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#DABDB8",
      borderWidth: 1,
    });
    expect(
      within(notice).getByText("No pudimos marcar resuelta la falla. Inténtalo de nuevo."),
    ).toHaveStyle({ color: "#4A4A4A", fontSize: 16 });
  });

  it("asks about a counted type in its own words", async () => {
    const { screen } = await openFaults({
      "branch-centro": { open: [balonesFault], resolved: [] },
    });

    await fireEvent.press(screen.getByTestId("fault-issue-balones"));
    await fireEvent.press(await screen.findByRole("button", { name: "Marcar resuelta" }));

    expect(await screen.findByText("¿Marcar resuelta la falla de Balones?")).toBeOnTheScreen();
    // Redesign E-D38a.
    expect(screen.getByText("Vuelven a estar disponibles.")).toBeOnTheScreen();
  });

  it("lists the resolved ones with who resolved or wrote them off (E-H10)", async () => {
    const { screen } = await openFaults({
      "branch-centro": { open: [], resolved: [resolvedFault, writtenOffFault] },
    });

    await fireEvent.press(screen.getByRole("tab", { name: "Resueltas" }));

    expect(await screen.findByText(/^Resuelta por Ana Méndez · /)).toBeOnTheScreen();
    expect(screen.getByText(/^Dada de baja por Ana Méndez · /)).toBeOnTheScreen();
    expect(screen.getByText("Balones · 2 dañados")).toBeOnTheScreen();
  });

  // Audit 2-123: the empty tab said nothing.
  it("says when nothing was resolved in the Branch", async () => {
    const { screen } = await openFaults({ "branch-centro": { open: [], resolved: [] } });

    await fireEvent.press(screen.getByRole("tab", { name: "Resueltas" }));

    expect(await screen.findByText("Sin fallas resueltas")).toBeOnTheScreen();
    expect(screen.queryByText("No hay fallas abiertas")).toBeNull();
  });

  it("says when nothing is open in the Branch (E-H11)", async () => {
    const { screen } = await openFaults({ "branch-centro": { open: [], resolved: [] } });

    expect(screen.getByRole("tab", { name: "Abiertas · 0" })).toBeOnTheScreen();
    expect(await screen.findByText("No hay fallas abiertas")).toBeOnTheScreen();
    // Board E-H11: the empty block sits in the kit's white tarjeta.
    expect(screen.getByTestId("empty-state-illustration")).toHaveStyle({ height: 148 });
    expect(screen.getByText("No hay fallas abiertas").parent?.parent).toHaveStyle({
      backgroundColor: "transparent",
      borderColor: "#DABDB8",
      borderRadius: 0,
    });
    // §3.6: an empty state is its drawing and one sentence, no second line.
    expect(
      screen.queryByText(
        "Todo el equipo de Centro se puede usar. Si una instructora reporta una falla, te avisamos y aparece aquí.",
      ),
    ).toBeNull();
  });
});

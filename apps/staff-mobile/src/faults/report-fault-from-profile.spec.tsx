import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { routeFetcher } from "../test-support";
import { postedBody } from "../trainer/report-fault-fixtures";
import { openFaultFromProfile, profileFaultRoutes } from "./fault-profile-fixtures";

jest.setTimeout(60_000);

// Redesign round 2 (E-I17, E-I10e, E-I13b): the Trainer and the Assistant
// report a fault from Perfil, on a Branch rather than a class.
describe("Fault report from Perfil", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("opens her only Branch's form and sends the fault there (E-I10e, E-I13b)", async () => {
    const fetcher = routeFetcher(profileFaultRoutes("assistant", ["Achumani"]));
    const screen = await openFaultFromProfile(fetcher, "assistant");

    expect(await screen.findByText("Equipos de la sucursal Achumani")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Volver a Perfil" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reformer" })).toBeSelected();
    await fireEvent.press(screen.getByRole("button", { name: "Reformer 3" }));
    await fireEvent.changeText(screen.getByLabelText("¿Qué pasó?"), "El resorte rojo se soltó.");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar reporte" }));

    expect(await screen.findByText("Gracias por avisar")).toBeOnTheScreen();
    expect(
      screen.getByText("Administración ya puede ver la falla del Reformer 3."),
    ).toBeOnTheScreen();
    expect(postedBody(fetcher)).toEqual([
      { equipmentId: "reformer-3", description: "El resorte rojo se soltó.", outOfService: false },
    ]);
    expect(
      fetcher.mock.calls.some(([input]) =>
        String(input).endsWith("/api/v1/staff/branches/branch-achumani/equipment-issues"),
      ),
    ).toBe(true);

    await fireEvent.press(screen.getByRole("button", { name: "Listo" }));
    await waitFor(() => expect(screen.getByTestId("profile-group-help")).toBeOnTheScreen());
  });

  it("asks which Branch first when she works in two (E-I17)", async () => {
    const fetcher = routeFetcher(profileFaultRoutes("trainer", ["Achumani", "Norte"]));
    const screen = await openFaultFromProfile(fetcher, "trainer");

    expect(await screen.findByText("¿En qué sucursal está el equipo?")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Volver a Perfil" })).toBeOnTheScreen();
    const list = within(screen.getByTestId("fault-branch-picker"));
    await waitFor(() => expect(list.getByText("Av. Ballivián 1234")).toBeOnTheScreen());
    expect(list.getByText("Achumani")).toBeOnTheScreen();
    expect(list.getByText("Norte")).toBeOnTheScreen();
    expect(list.getByText("Calle 21 de Calacoto")).toBeOnTheScreen();
    expect(list.queryByText("Centro")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: /^Norte/ }));

    expect(await screen.findByText("Equipos de la sucursal Norte")).toBeOnTheScreen();
    // E-I10e: the form goes back to Perfil, with no class line.
    expect(screen.getByRole("button", { name: "Volver a Perfil" })).toBeOnTheScreen();
  });

  // Tester nit: while the equipment loads, the band (title and back) is there.
  it("shows the band while the Branch's equipment loads", async () => {
    const fetcher = routeFetcher({
      ...profileFaultRoutes("trainer", ["Achumani", "Norte"]),
      "/api/v1/staff/branches/branch-norte/equipment": () =>
        new Promise<Response>(() => undefined) as unknown as Response,
    });
    const screen = await openFaultFromProfile(fetcher, "trainer");
    await fireEvent.press(await screen.findByRole("button", { name: /^Norte/ }));

    expect(await screen.findByLabelText("Cargando equipos")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Reportar una falla" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Volver a Perfil" })).toBeOnTheScreen();
  });
});

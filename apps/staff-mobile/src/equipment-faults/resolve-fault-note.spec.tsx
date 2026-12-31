import { cleanup, fireEvent, render } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { staffMember } from "../test-support/usability-fixtures";
import { faultsApi, reformerFault, withFaults } from "./equipment-faults-test-support";

jest.setTimeout(20_000);

const noise = { ...reformerFault, id: "issue-noise", description: "Hace ruido." };
const spring = { ...reformerFault, id: "issue-spring", description: "Resorte roto." };

async function askToResolveNoise(open: unknown[]) {
  const fetcher = withFaults(
    routeFetcher({
      "/api/v1/staff-members/current": () =>
        jsonResponse(staffMember("administrator", "Ana Méndez")),
      "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
      "/api/v1/administrator/payments/pending": () => jsonResponse([]),
      "/api/v1/branches": () =>
        jsonResponse([{ id: "branch-centro", name: "Centro", address: "Calle Ayacucho 245" }]),
    }),
    faultsApi({ "branch-centro": { open, resolved: [] } }),
  );
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
  await fireEvent.press(await screen.findByRole("button", { name: /^Fallas, \d, Abiertas?$/ }));
  await fireEvent.press(await screen.findByTestId("fault-issue-noise"));
  await fireEvent.press(await screen.findByRole("button", { name: "Marcar resuelta" }));
  await screen.findByText("¿Marcar resuelta la falla del Reformer 2?");
  return screen;
}

const back = "El Reformer 2 vuelve a estar disponible.";
const unlessAnother =
  "El Reformer 2 vuelve a contar como disponible si no tiene otra falla abierta que lo deje fuera de servicio.";

// back-office/CONTEXT.md: a machine is out of service while any open fault keeps it so.
describe("what resolving a fault says of its machine", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("does not promise it back while another open fault keeps it out", async () => {
    const screen = await askToResolveNoise([noise, spring]);
    expect(screen.queryByText(back)).toBeNull();
    expect(screen.getByText(unlessAnother)).toBeOnTheScreen();
  });

  it.each([
    ["it is its only fault", [noise]],
    ["its other fault lets it be used", [noise, { ...spring, outOfService: false }]],
    ["the other fault is another machine's", [noise, { ...spring, equipmentId: "equipment-3" }]],
  ])("says it is back when %s", async (_case, open) => {
    const screen = await askToResolveNoise(open);
    expect(screen.getByText(back)).toBeOnTheScreen();
  });
});

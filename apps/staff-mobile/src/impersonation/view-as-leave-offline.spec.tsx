import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, createSessionManager } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const profile = (id: string, name: string, role: string) => ({
  id,
  name,
  email: `${id}@example.com`,
  phone: null,
  role,
  gender: "female",
  branches: [],
});
const administrator = profile("staff-1", "Paola Mendoza", "administrator");
const trainer = profile("staff-2", "Emma Vargas", "trainer");
const strip = "Viendo como Emma Vargas";
const failure = "No pudimos salir. Inténtalo de nuevo.";
const settle = (time: number) => act(async () => new Promise((done) => setTimeout(done, time)));

/** The app as Emma for that long, over a server that keeps the time itself. */
async function viewAs(milliseconds: number) {
  const expiresAt = new Date(Date.now() + milliseconds).toISOString();
  const network = { down: false };
  let ended = false;
  // Jest's Date stands still here, so the server measures its own time.
  const started = performance.now();
  const acting = () => !ended && performance.now() - started < milliseconds - 200;
  const reach = <T,>(answer: () => T): T => {
    if (network.down) throw new TypeError("Network request failed");
    return answer();
  };
  const fetcher = routeFetcher({
    "/api/v1/staff-members/current": () =>
      reach(() => jsonResponse(acting() ? trainer : administrator)),
    "/api/v1/notifications/unread-count": () => reach(() => jsonResponse({ unread: 0 })),
    "/api/v1/administrator/payments/pending": () => reach(() => jsonResponse([])),
    "/api/v1/trainer/sessions": () => reach(() => jsonResponse([])),
    "DELETE /api/v1/impersonations/current": () =>
      reach(() => {
        ended = true;
        return new Response(null, { status: 204 });
      }),
  });
  const identity = { kind: "staff" as const, branchIds: [] };
  const sessionManager = createSessionManager({
    acceptedIdentityKind: "staff",
    clearAccountCache: async () => undefined,
    credentialStore: {
      clear: async () => undefined,
      load: async () => "credential",
      save: async () => undefined,
    },
    resolveCurrent: async () =>
      reach(() =>
        acting()
          ? ({
              accountId: "account-2",
              identity: { ...identity, role: "trainer", staffMemberId: "staff-2" },
              impersonation: {
                id: "impersonation-1",
                staffMemberId: "staff-2",
                staffMemberName: "Emma Vargas",
                role: "trainer",
                gender: "female",
                expiresAt,
              },
            } as never)
          : {
              accountId: "account-1",
              identity: { ...identity, role: "administrator", staffMemberId: "staff-1" },
            },
      ),
    revokeCurrent: async () => undefined,
  });
  const screen = await render(
    <App runtime={{ ...createStaffRuntime(fetcher, "administrator"), sessionManager }} />,
  );
  await screen.findByText(strip);
  return { network, screen };
}

// Test 67 A: she always gets back to her own app, and hears it when she cannot.
describe("leaving «Ver la app como…» without a connection", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("returns on its own once the connection is back after the time ran out", async () => {
    const { network, screen } = await viewAs(1_500);
    network.down = true;
    await settle(2_500);
    expect(screen.getByText(strip)).toBeOnTheScreen();
    // Nobody asked to leave: the strip alone says where she is.
    expect(screen.queryByText(failure)).toBeNull();

    network.down = false;
    await waitFor(() => expect(screen.queryByText(strip)).toBeNull(), { timeout: 8_000 });
    expect(
      screen.getByText("Terminó el tiempo para ver la app como Emma Vargas."),
    ).toBeOnTheScreen();
  });

  it("says that «Salir» did not work, and leaves on the next try", async () => {
    const { network, screen } = await viewAs(20 * 60_000);
    network.down = true;
    await fireEvent.press(screen.getByTestId("impersonation-exit"));
    expect(await screen.findByText(failure)).toBeOnTheScreen();
    expect(screen.getByText(strip)).toBeOnTheScreen();

    network.down = false;
    await fireEvent.press(screen.getByTestId("impersonation-exit"));
    await waitFor(() => expect(screen.queryByText(strip)).toBeNull());
    expect(screen.queryByText(failure)).toBeNull();
    expect(screen.getByText("Dejaste de ver la app como Emma Vargas.")).toBeOnTheScreen();
  });
});

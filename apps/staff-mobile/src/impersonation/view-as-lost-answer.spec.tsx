import { act, cleanup, fireEvent, render, screen } from "@testing-library/react-native";
import { clearMobileQueryCache, createSessionManager } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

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
const member = {
  ...trainer,
  accountId: "account-2",
  branchIds: ["branch-1"],
  status: "active",
  activationExpiresAt: null,
};
const lost = () => {
  throw new TypeError("Network request failed");
};
const failure = "No pudimos empezar a ver la app como esa persona. Inténtalo de nuevo.";

// ADR-0100: once the server records the start, every request acts as that
// Staff Member, whatever this phone got to hear. The strip and its «Salir»
// must follow the server, or nobody can leave.
describe("«Ver la app como…» when the connection fails", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  const openTheTeam = async ({
    lostSessionReads = 0,
    onStart,
  }: {
    lostSessionReads?: number;
    onStart: "answered" | "answer lost" | "never arrived";
  }) => {
    let acting: object | undefined;
    let toLose = 0;
    const refused = () => jsonResponse({ status: 403, code: "staff_access_denied" }, 403);
    const fetcher = routeFetcher({
      "/api/v1/staff-members/current": () =>
        jsonResponse(acting === undefined ? administrator : trainer),
      "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
      "/api/v1/administrator/payments/pending": () => jsonResponse([]),
      "/api/v1/administrator/staff-members": () =>
        acting === undefined
          ? jsonResponse({ items: [member], page: 1, pageSize: 100, totalItems: 1 })
          : refused(),
      "/api/v1/branches": () => jsonResponse([{ id: "branch-1", name: "Equipetrol", address: "" }]),
      "/api/v1/trainer/sessions": () => jsonResponse([]),
      "POST /api/v1/impersonations": () => {
        if (onStart === "never arrived") return lost();
        if (acting !== undefined) return refused();
        acting = {
          id: "impersonation-1",
          staffMemberId: "staff-2",
          staffMemberName: "Emma Vargas",
          role: "trainer",
          gender: "female",
          expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
        };
        toLose = lostSessionReads;
        return onStart === "answer lost" ? lost() : jsonResponse(acting, 201);
      },
    });
    const sessionManager = createSessionManager({
      acceptedIdentityKind: "staff",
      clearAccountCache: async () => undefined,
      credentialStore: {
        clear: async () => undefined,
        load: async () => "credential",
        save: async () => undefined,
      },
      resolveCurrent: async () => {
        if (toLose > 0) {
          toLose -= 1;
          return lost();
        }
        const identity = { kind: "staff" as const, branchIds: [] };
        return acting === undefined
          ? {
              accountId: "account-1",
              identity: { ...identity, role: "administrator", staffMemberId: "staff-1" },
            }
          : ({
              accountId: "account-2",
              identity: { ...identity, role: "trainer", staffMemberId: "staff-2" },
              impersonation: acting,
            } as never);
      },
      revokeCurrent: async () => undefined,
    });
    await render(
      <App runtime={{ ...createStaffRuntime(fetcher, "administrator"), sessionManager }} />,
    );
    await fireEvent.press(await screen.findByTestId("tab-profile"));
    await fireEvent.press(await screen.findByRole("button", { name: "Ver la app como…" }));
    await screen.findByRole("button", { name: "Emma Vargas" });
  };
  const start = async () => {
    await fireEvent.press(screen.getByRole("button", { name: "Emma Vargas" }));
    await fireEvent.press(screen.getByTestId("view-as-confirm"));
    await act(async () => new Promise((done) => setTimeout(done, 100)));
  };
  const expectTheWayOut = () => {
    expect(screen.getByText("Viendo como Emma Vargas")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Salir de ver como Emma Vargas" })).toBeOnTheScreen();
  };

  it("shows the strip when the answer to the start is lost", async () => {
    await openTheTeam({ onStart: "answer lost" });
    await start();

    expectTheWayOut();
  });

  it("shows the strip when the session read after the start is lost", async () => {
    await openTheTeam({ lostSessionReads: 1, onStart: "answered" });
    await start();

    expectTheWayOut();
  });

  it("shows the strip on the next try when nothing could be read before", async () => {
    await openTheTeam({ lostSessionReads: 1, onStart: "answer lost" });
    await start();
    expect(screen.getByText(failure)).toBeOnTheScreen();

    await start();

    expectTheWayOut();
  });

  it("says it could not start when the server recorded nothing", async () => {
    await openTheTeam({ onStart: "never arrived" });
    await start();

    expect(screen.getByText(failure)).toBeOnTheScreen();
    expect(screen.queryByText("Viendo como Emma Vargas")).toBeNull();
  });
});

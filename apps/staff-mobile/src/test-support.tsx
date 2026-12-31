import { fireEvent } from "@testing-library/react-native";
import type { AppRole, MobileRuntime } from "@pilates/mobile-core";
import { noBiometrics } from "@pilates/mobile-core/testing";

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
    status,
  });
}

type Route = (init?: RequestInit) => Response | Promise<Response>;

// The Studio Settings in force today (BKM-004), answered unless a spec routes
// `/api/v1/studio-rules` itself.
export const studioRules = {
  cancellationWindowMinutes: 150,
  evaluationPriceCentavos: 7_000,
  plansFromPriceCentavos: 56_000,
  startDateLimitDays: 14,
  openingDate: null,
  bookingWindowDays: 7,
};

const defaultRoutes: Record<string, Route> = {
  "/api/v1/studio-rules": () => jsonResponse(studioRules),
  // What an Inicio counts: nobody and nothing waits, unless a spec says so. A
  // list left out would answer 404, which an Inicio now shows as a failure.
  "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
  "/api/v1/administrator/days-off": () => jsonResponse({ items: [] }),
  "/api/v1/administrator/first-class": () =>
    jsonResponse({ month: "2026-12", missed: [], came: [] }),
  "/api/v1/administrator/unfinished-purchases": () => jsonResponse({ items: [], totalItems: 0 }),
  // ADR-0019: showing the QR asks for its price first; no place depends on it.
  "/api/v1/assistant/clients/client-lucia/qr-hold": (init) =>
    init?.method === "DELETE"
      ? new Response(null, { status: 204 })
      : jsonResponse({ amountDueCentavos: 56_000, heldUntil: null }),
  "/api/v1/transfer-instructions/qr": () =>
    new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "Content-Type": "image/png" } }),
};

export function routeFetcher(routes: Record<string, Route>): jest.Mock & typeof globalThis.fetch {
  return jest.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = typeof input === "string" ? input : input.toString();
    const method = init?.method?.toUpperCase() ?? "GET";
    const bare = path.split("?")[0] ?? path;
    const route =
      routes[`${method} ${path}`] ??
      routes[path] ??
      routes[`${method} ${bare}`] ??
      routes[bare] ??
      defaultRoutes[bare];
    return Promise.resolve(
      route === undefined ? jsonResponse({ code: "not_found", status: 404 }, 404) : route(init),
    );
  }) as unknown as jest.Mock & typeof globalThis.fetch;
}

export function createStaffRuntime(
  fetcher: typeof globalThis.fetch,
  role: Exclude<AppRole, "client"> = "trainer",
  overrides: Pick<MobileRuntime, "installationIdentifier" | "pushPlatform"> = {},
) {
  return {
    allowedLinkHosts: ["links.emmapilates.test"],
    linkIdentityKind: "staff" as const,
    apiFetcher: fetcher,
    authenticationApi: {
      activateAccount: jest.fn(),
      cancelRegistration: jest.fn(),
      completeEmailChange: jest.fn(),
      completePasswordRecovery: jest.fn(),
      correctRegistrationEmail: jest.fn(),
      inspectLink: jest.fn(),
      lookUpReferralCode: jest.fn(),
      readRegistrationStatus: jest.fn().mockResolvedValue("pending"),
      register: jest.fn(),
      requestPasswordRecovery: jest.fn(),
      resendRegistrationVerification: jest.fn(),
      verifyClientEmail: jest.fn(),
    },
    linkSource: {
      addEventListener: () => ({ remove: jest.fn() }),
      getInitialURL: async () => null,
    },
    login: jest.fn(),
    sessionManager: {
      ...noBiometrics,
      endLocally: jest.fn(),
      refresh: jest.fn().mockResolvedValue(null),
      hasBiometricSession: jest.fn().mockResolvedValue(false),
      logout: jest.fn(),
      restore: jest.fn().mockResolvedValue({ accountId: "account-1", role }),
      start: jest.fn(),
      unlockWithBiometrics: jest.fn().mockResolvedValue({ status: "cancelled" }),
    },
    ...overrides,
  };
}

/**
 * E-D01: the Administrator's payments to confirm open from the block on her
 * home («Por confirmar · N»), no longer on the home itself.
 */
export async function openToConfirm(screen: {
  findByTestId: (id: string, options?: object, wait?: { timeout: number }) => Promise<unknown>;
}) {
  const block = await screen.findByTestId("administrator-home-to-confirm", {}, { timeout: 10_000 });
  await fireEvent.press(block as never);
}

type TreeNode = { parent: TreeNode | null; props: { testID?: string } };

/**
 * Whether a node sits in the tablet's centred column (CenteredCard). The
 * boards keep the header full width at the gutter, outside it (SG-13).
 */
export function insideCenteredColumn(node: TreeNode): boolean {
  for (let current = node.parent; current !== null; current = current.parent) {
    if (current.props.testID === "assistant-centered-card") return true;
  }
  return false;
}

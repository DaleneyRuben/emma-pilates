import { fireEvent, render, waitFor } from "@testing-library/react-native";

import App from "../../App";
import { staffRoutes } from "../profile/staff-pay-test-support";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { quantityType, type SessionType, unit, unitType } from "../trainer/report-fault-fixtures";

// E-I17, E-I10e, E-I13b: a fault reported from Perfil, on a Branch.
const addresses: Record<string, string> = {
  Achumani: "Av. Ballivián 1234",
  Norte: "Calle 21 de Calacoto",
};

export const branchStudio = (): SessionType[] => [
  unitType("Reformer", [unit("Reformer", 3), unit("Reformer", 4)]),
  quantityType("Balones", 11),
];

export function profileFaultRoutes(
  role: "trainer" | "assistant",
  branches: string[],
  post: () => Response = () => jsonResponse({ id: "issue-1" }, 201),
) {
  const member = {
    id: `staff-${role}`,
    name: role === "trainer" ? "Daniela Ortiz" : "Camila Rojas",
    email: `${role}@example.com`,
    phone: "+591 70000002",
    role,
    gender: "female",
    branches: branches.map((name) => ({ id: `branch-${name.toLowerCase()}`, name })),
    photo: null,
  };
  const equipment = Object.fromEntries(
    branches.map((name) => [
      `/api/v1/staff/branches/branch-${name.toLowerCase()}/equipment`,
      () => jsonResponse({ branchId: `branch-${name.toLowerCase()}`, types: branchStudio() }),
    ]),
  );
  const posts = Object.fromEntries(
    branches.map((name) => [
      `POST /api/v1/staff/branches/branch-${name.toLowerCase()}/equipment-issues`,
      post,
    ]),
  );
  return {
    ...staffRoutes(member),
    "/api/v1/referral-codes/current": () =>
      jsonResponse({ referralCode: "DANIELA", editableFrom: null }),
    "/api/v1/staff-members/current/payout-qr": () => jsonResponse({ payoutQr: null }),
    "/api/v1/branches": () =>
      jsonResponse(
        ["Achumani", "Norte", "Centro"].map((name) => ({
          id: `branch-${name.toLowerCase()}`,
          name,
          address: addresses[name] ?? "Av. Arce 2000",
        })),
      ),
    ...equipment,
    ...posts,
  };
}

export async function openFaultFromProfile(
  fetcher: ReturnType<typeof routeFetcher>,
  role: "trainer" | "assistant",
) {
  const screen = await render(<App runtime={createStaffRuntime(fetcher, role)} />);
  await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  await fireEvent.press(screen.getByTestId("tab-profile"));
  await fireEvent.press(await screen.findByRole("button", { name: "Reportar una falla" }));
  return screen;
}

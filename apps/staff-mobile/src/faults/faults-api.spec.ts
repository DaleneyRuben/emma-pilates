import { StaffApiError } from "../staff-api-error";
import { answering, onlyCall } from "../test-support/api-calls";
import { createFaultsApi } from "./faults-api";

const issue = { id: "issue-1" };

// Redesign round 2 (P0C item 4): a fault reported from Perfil names its Branch (E-I17).
describe("Faults API", () => {
  it("reports a Branch's broken unit", async () => {
    const fetcher = answering(201, issue);

    await expect(
      createFaultsApi(fetcher).reportBranchIssue("branch-centro", {
        description: "No frena",
        equipmentId: "unit-2",
        outOfService: true,
      }),
    ).resolves.toEqual(issue);
    expect(onlyCall(fetcher)).toEqual({
      path: "/api/v1/staff/branches/branch-centro/equipment-issues",
      method: "POST",
      body: { description: "No frena", equipmentId: "unit-2", outOfService: true },
    });
  });

  it("keeps the problem code of a refused report", async () => {
    const fetcher = answering(409, { code: "equipment_damage_exceeds_usable", status: 409 });

    await expect(
      createFaultsApi(fetcher).reportBranchIssue("branch-centro", {
        description: "Rotas",
        typeId: "type-mat",
        quantity: 9,
      }),
    ).rejects.toEqual(new StaffApiError(409, "equipment_damage_exceeds_usable"));
  });
});

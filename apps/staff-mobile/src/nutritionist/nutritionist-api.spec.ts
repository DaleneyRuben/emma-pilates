import { StaffApiError } from "../staff-api-error";
import { dayOff } from "../test-support/usability-fixtures";
import { answering, onlyCall } from "../test-support/api-calls";
import { createNutritionistApi } from "./nutritionist-api";

// Redesign round 2 (P0C item 4): «Bloquear días» (E-N11, N11a).
describe("Nutritionist API", () => {
  it("asks for days off with their reason", async () => {
    const fetcher = answering(201, dayOff());

    await expect(
      createNutritionistApi(fetcher).requestDaysOff({
        startsOn: "2026-12-14",
        endsOn: "2026-12-16",
        reason: "Viaje familiar",
      }),
    ).resolves.toEqual(dayOff());
    expect(onlyCall(fetcher)).toEqual({
      path: "/api/v1/nutritionist/days-off",
      method: "POST",
      body: { startsOn: "2026-12-14", endsOn: "2026-12-16", reason: "Viaje familiar" },
    });
  });

  it("withdraws a pending request", async () => {
    const fetcher = answering(204);

    await createNutritionistApi(fetcher).withdrawDaysOff("day-off-1");

    expect(onlyCall(fetcher)).toMatchObject({
      path: "/api/v1/nutritionist/days-off/day-off-1",
      method: "DELETE",
    });
  });

  it("keeps the problem code of a refused request", async () => {
    const fetcher = answering(409, { code: "days_off_overlap", status: 409 });

    await expect(
      createNutritionistApi(fetcher).requestDaysOff({
        startsOn: "2026-12-14",
        endsOn: "2026-12-16",
        reason: "Viaje",
      }),
    ).rejects.toEqual(new StaffApiError(409, "days_off_overlap"));
  });
});

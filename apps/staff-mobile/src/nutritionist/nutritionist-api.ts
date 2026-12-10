import {
  requestDaysOff,
  withdrawDaysOff,
  type DayOffDto,
  type RequestDayOffDto,
} from "@pilates/api-contracts";

import { requireStaffSuccess } from "../staff-api-error";

export type NutritionistApi = {
  requestDaysOff: (request: RequestDayOffDto) => Promise<DayOffDto>;
  withdrawDaysOff: (dayOffId: string) => Promise<void>;
};

// Staff usability 2.3 (E-N11, N11a): days off block at once, or wait for
// administration when evaluations are booked on them.
export function createNutritionistApi(fetcher: typeof globalThis.fetch): NutritionistApi {
  return {
    async requestDaysOff(request) {
      return requireStaffSuccess(await requestDaysOff(request, undefined, fetcher));
    },
    async withdrawDaysOff(dayOffId) {
      requireStaffSuccess(await withdrawDaysOff(dayOffId, undefined, fetcher));
    },
  };
}

import type { FreezeReviewDto } from "@pilates/api-contracts";

/**
 * 354: a health pause two Plans share is one row of «Decididas», with all its
 * days and the Plan it ends on. The API says which rows are the same pause.
 */
export function wholeHealthPauses(
  freezes: readonly FreezeReviewDto[],
): FreezeReviewDto[] {
  // The oldest of its rows says when it was given; the renewal came later.
  const given = new Map<string, FreezeReviewDto>();
  for (const freeze of freezes) {
    const id = freeze.wholePause?.id;
    if (id === undefined) continue;
    const kept = given.get(id);
    if (
      kept === undefined ||
      (freeze.decidedAt ?? "") < (kept.decidedAt ?? "")
    ) {
      given.set(id, freeze);
    }
  }
  return freezes.flatMap((freeze) => {
    const whole = freeze.wholePause;
    if (whole === undefined) return [freeze];
    if (given.get(whole.id) !== freeze) return [];
    const last = whole.halves.at(-1);
    return [
      {
        ...freeze,
        startsOn: whole.startsOn,
        endsOn: whole.endsOn,
        // Past the end of the list, the day it was given is not known.
        ...(whole.halves[0]?.id === freeze.id ? {} : { decidedAt: null }),
        ...(last === undefined
          ? {}
          : {
              planName: last.planName,
              planEndsOn: last.planEndsOnBefore,
              planEndsOnAfter: last.planEndsOn,
            }),
      },
    ];
  });
}

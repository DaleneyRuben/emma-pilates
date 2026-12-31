import type { Prisma } from '../../generated/prisma/client';
import { SessionState } from '../../generated/prisma/enums';
import { boliviaDate } from '../../time/bolivia-time';
import { runningSchedule } from '../sessions/running-schedule';

/** The classes ahead and the running weekly series a Trainer leads. */
export const countTrainerCommitments = async (
  client: Prisma.TransactionClient,
  input: { staffMemberId: string; branchIds?: string[]; now: Date },
): Promise<number> => {
  const branchFilter =
    input.branchIds === undefined ? {} : { branchId: { in: input.branchIds } };
  const [sessions, schedules] = await Promise.all([
    client.session.count({
      where: {
        trainerStaffMemberId: input.staffMemberId,
        state: SessionState.SCHEDULED,
        startsAt: { gt: input.now },
        ...branchFilter,
      },
    }),
    client.sessionSchedule.count({
      where: {
        trainerStaffMemberId: input.staffMemberId,
        ...runningSchedule(client, boliviaDate(input.now)),
        ...branchFilter,
      },
    }),
  ]);
  return sessions + schedules;
};

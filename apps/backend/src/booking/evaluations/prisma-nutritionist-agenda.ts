import {
  EvaluationState,
  type Prisma,
  type PrismaClient,
} from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate, boliviaInstant } from '../../time/bolivia-time';
import {
  clientContactSelect,
  clientNamePhotoAndPhone,
} from '../client/client-photo-of';
import {
  attendanceOf,
  type EvaluationAttendance,
} from './evaluation-attendance';
import {
  decodeCursor,
  pageOf,
  pageSize,
  requireNutritionist,
  type Page,
} from './evaluation-page';
import { readEvaluationKinds } from './evaluation-kinds';
import { evaluationSlotMinutes } from './evaluation-rules';
import { occupyingEvaluation } from './paid-evaluation-reschedule';

export type NutritionistAgendaEntry = {
  evaluationId: string;
} & ReturnType<typeof clientNamePhotoAndPhone> & {
    startsAt: Date;
    endsAt: Date;
    durationMinutes: number;
    branchId: string;
    branchName: string;
    kind: 'first' | 'follow_up';
    paymentConfirmed: boolean;
    attendance: EvaluationAttendance;
  };

export type NutritionistAgendaQuery = {
  from?: Date;
  // BG-5: ended Evaluations and «Faltó» ones too, from `from` or today.
  includeEnded?: boolean;
  cursor?: string;
  limit?: number;
};

// Without includeEnded the agenda stays what 1.5.0 reads: booked
// Evaluations that have not ended. With it the Nutritionist also sees the
// ended and «Faltó» ones, which she can mark with no time limit (OQ-10 b).
const windowOf = (
  query: NutritionistAgendaQuery,
  staffMemberId: string,
  now: Date,
): Prisma.EvaluationWhereInput => {
  const fromStart =
    query.from === undefined ? undefined : boliviaInstant(query.from, 0);
  if (query.includeEnded === true) {
    return {
      state: { in: [EvaluationState.BOOKED, EvaluationState.NO_SHOW] },
      slotReleasedAt: null,
      slot: {
        nutritionistStaffMemberId: staffMemberId,
        startsAt: { gte: fromStart ?? boliviaInstant(boliviaDate(now), 0) },
      },
    };
  }
  return {
    ...occupyingEvaluation,
    slot: {
      nutritionistStaffMemberId: staffMemberId,
      endsAt: { gt: now },
      ...(fromStart === undefined ? {} : { startsAt: { gte: fromStart } }),
    },
  };
};

export const listNutritionistAgenda = async (
  prisma: PrismaClient,
  now: Date,
  query: NutritionistAgendaQuery,
  principal: AuthenticatedPrincipal,
): Promise<Page<NutritionistAgendaEntry>> => {
  const staffMemberId = requireNutritionist(principal);
  const limit = pageSize(query.limit);
  const after = query.cursor === undefined ? null : decodeCursor(query.cursor);

  const rows = await prisma.evaluation.findMany({
    where: {
      AND: [
        windowOf(query, staffMemberId, now),
        after === null
          ? {}
          : {
              OR: [
                { slot: { startsAt: { gt: after.startsAt } } },
                { slot: { startsAt: after.startsAt }, id: { gt: after.id } },
              ],
            },
      ],
    },
    orderBy: [{ slot: { startsAt: 'asc' } }, { id: 'asc' }],
    take: limit + 1,
    select: {
      id: true,
      clientId: true,
      state: true,
      attendedAt: true,
      client: clientContactSelect,
      slot: {
        select: {
          startsAt: true,
          endsAt: true,
          branchId: true,
          branch: { select: { name: true } },
        },
      },
    },
  });

  const kindOf = await readEvaluationKinds(
    prisma,
    rows.map((row) => row.clientId),
  );

  return pageOf(
    rows.map((row) => ({
      evaluationId: row.id,
      ...clientNamePhotoAndPhone(row.client),
      startsAt: row.slot.startsAt,
      endsAt: row.slot.endsAt,
      durationMinutes: evaluationSlotMinutes,
      branchId: row.slot.branchId,
      branchName: row.slot.branch.name,
      kind: kindOf(row.clientId, row.slot.startsAt),
      // Staff usability 2.1: staff never see paid or unpaid, and the
      // Nutritionist no longer cancels. Kept false for 1.5.0 builds.
      paymentConfirmed: false,
      attendance: attendanceOf(row),
    })),
    limit,
    (item) => ({ startsAt: item.startsAt, id: item.evaluationId }),
  );
};

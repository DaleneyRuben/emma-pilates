import type { PrismaClient } from '../../generated/prisma/client';
import { redraftNutritionistPayOfEvaluation } from '../../back-office/payroll/nutritionist-statement-redraft';
import { retrySerializable } from '../../database/retry-serializable';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { BookingAccessDeniedError } from '../commands/create-booking';
import {
  assertAttendanceMarkable,
  attendanceOf,
  attendanceWrite,
  type EvaluationAttendance,
} from './evaluation-attendance';
import { EvaluationRuleError } from './evaluation-errors';

const serializable = { isolationLevel: 'Serializable' } as const;

// BG-5 (OQ-10 b): the Nutritionist of the slot, or an Administrator, marks
// «Asistió» or «Faltó», switches between them, or clears the mark. Repeating
// the current mark changes nothing, so «Asistió» keeps its first instant.
export const createPrismaEvaluationAttendance = (
  prisma: PrismaClient,
  now: () => Date,
) => {
  const mark =
    (attendance: EvaluationAttendance) =>
    async (
      evaluationId: string,
      principal: AuthenticatedPrincipal,
    ): Promise<void> => {
      const identity = principal.identity;
      if (
        identity.kind !== 'staff' ||
        (identity.role !== 'nutritionist' && identity.role !== 'administrator')
      ) {
        throw new BookingAccessDeniedError();
      }
      const at = now();
      await retrySerializable(() =>
        prisma.$transaction(async (transaction) => {
          const evaluation = await transaction.evaluation.findUnique({
            where: { id: evaluationId },
            select: {
              id: true,
              state: true,
              attendedAt: true,
              slotReleasedAt: true,
              slot: {
                select: { startsAt: true, nutritionistStaffMemberId: true },
              },
            },
          });
          if (evaluation === null) {
            throw new EvaluationRuleError(
              'evaluation_not_found',
              'Evaluation not found',
            );
          }
          if (
            identity.role === 'nutritionist' &&
            evaluation.slot.nutritionistStaffMemberId !== identity.staffMemberId
          ) {
            throw new BookingAccessDeniedError();
          }
          assertAttendanceMarkable(
            { ...evaluation, startsAt: evaluation.slot.startsAt },
            at,
          );
          if (attendanceOf(evaluation) === attendance) return;
          await transaction.evaluation.update({
            where: { id: evaluation.id },
            data: attendanceWrite(attendance, at),
          });
        }, serializable),
      );
      // Review finding 5 (PR #447): her open statement follows the mark at
      // once; a failed redraft never fails the saved mark.
      await redraftNutritionistPayOfEvaluation(prisma, evaluationId, at);
    };

  return {
    recordEvaluationAttended: mark('attended'),
    recordEvaluationNoShow: mark('no_show'),
    clearEvaluationAttendance: mark(null),
  };
};

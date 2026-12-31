import {
  EvaluationState,
  PaymentState,
  type Prisma,
  type PrismaClient,
} from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import {
  clientContactSelect,
  clientNamePhotoAndPhone,
} from '../client/client-photo-of';
import { readEvaluationKinds } from '../evaluations/evaluation-kinds';

export type AdminEvaluationQuery = {
  page: number;
  pageSize: number;
  from?: Date;
  until?: Date;
  clientId?: string;
  nutritionistStaffMemberId?: string;
  branchId?: string;
};

// Staff usability 2.1: how it is covered; `paymentApproved` says apart whether
// its transfer was approved (audit V07-09).
const coverageOf = (paymentId: string | null): 'paid' | 'included' =>
  paymentId === null ? 'included' : 'paid';

const civil = (date: Date): string => date.toISOString().slice(0, 10);

// BG-9 (owner decision 2.1): the detail shows the Plan she has today, the
// same «active» as Clientas and Mi plan; the latest-ending one wins.
const readTodayPlans = async (
  prisma: PrismaClient,
  clientIds: string[],
  today: Date,
) => {
  const rows = await prisma.subscription.findMany({
    where: {
      clientId: { in: clientIds },
      state: 'ACTIVE',
      startsOn: { lte: today },
      endsOn: { gte: today },
    },
    orderBy: [{ endsOn: 'asc' }, { id: 'asc' }],
    select: { clientId: true, planNameSnapshot: true, endsOn: true },
  });
  return new Map(rows.map((row) => [row.clientId, row]));
};

// ADM-001 slice D: the Evaluation agenda, read by Administrator and
// Coordinator (ADR-0108). WEB-040: a Client's file reads all her
// Evaluations, newest first.
export const listAdminEvaluations = async (
  prisma: PrismaClient,
  query: AdminEvaluationQuery,
  now: Date,
) => {
  const forClient = query.clientId !== undefined;
  const where: Prisma.EvaluationWhereInput = {
    // Her file keeps the one she missed (audit V07-12); an agenda does not.
    state: forClient
      ? { in: [EvaluationState.BOOKED, EvaluationState.NO_SHOW] }
      : EvaluationState.BOOKED,
    // A released slot is no appointment (walkthrough finding 67); her
    // file still lists the Evaluation she paid for.
    ...(forClient ? { clientId: query.clientId } : { slotReleasedAt: null }),
    slot: {
      startsAt: { gte: query.from, lt: query.until },
      ...(query.branchId === undefined ? {} : { branchId: query.branchId }),
      ...(query.nutritionistStaffMemberId === undefined
        ? {}
        : { nutritionistStaffMemberId: query.nutritionistStaffMemberId }),
    },
  };
  const [rows, totalItems] = await Promise.all([
    prisma.evaluation.findMany({
      where,
      orderBy: [
        { slot: { startsAt: forClient ? 'desc' : 'asc' } },
        { id: 'asc' },
      ],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        clientId: true,
        state: true,
        paymentId: true,
        payment: { select: { state: true } },
        client: clientContactSelect,
        slot: {
          select: {
            startsAt: true,
            endsAt: true,
            branchId: true,
            branch: { select: { name: true } },
            nutritionist: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.evaluation.count({ where }),
  ]);
  const clientIds = [...new Set(rows.map((row) => row.clientId))];
  const [kindOf, plans] = await Promise.all([
    readEvaluationKinds(prisma, clientIds),
    readTodayPlans(prisma, clientIds, boliviaDate(now)),
  ]);
  return {
    items: rows.map((row) => {
      const plan = plans.get(row.clientId);
      return {
        evaluationId: row.id,
        clientId: row.clientId,
        ...clientNamePhotoAndPhone(row.client),
        nutritionistStaffMemberId: row.slot.nutritionist.id,
        nutritionistName: row.slot.nutritionist.name,
        branchId: row.slot.branchId,
        branchName: row.slot.branch.name,
        startsAt: row.slot.startsAt,
        endsAt: row.slot.endsAt,
        kind: kindOf(row.clientId, row.slot.startsAt),
        coverage: coverageOf(row.paymentId),
        ...(row.payment === null
          ? {}
          : { paymentApproved: row.payment.state === PaymentState.CONFIRMED }),
        missed: row.state === EvaluationState.NO_SHOW,
        planName: plan?.planNameSnapshot ?? null,
        planEndsOn: plan === undefined ? null : civil(plan.endsOn),
      };
    }),
    page: query.page,
    pageSize: query.pageSize,
    totalItems,
  };
};

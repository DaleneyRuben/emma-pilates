import type { PrismaClient } from '../../generated/prisma/client';
import {
  readPlanRenewals,
  renewalRateOf,
} from '../../booking/payments/plan-renewals';
import { boliviaDate, boliviaInstant } from '../../time/bolivia-time';
import { settingsInForce } from '../settings-in-force';
import { monthOfOperation, renewalTargetPercent } from './coordinator-pay';
import { readFirstPlans } from './first-plans';
import { readRoleStartDays } from './role-changes';
import { salariesInForce } from './salaried-pay-facts';
import type { CoordinatorMonthFacts } from './prisma-pay-statements';

// Booking owns Payments, Subscriptions, and Studio Settings. Back Office
// asks for them here and never writes those tables (ADR-0103). A new Client
// is her first real Plan, approved in the month (Bolivia time). «Renovó» is
// booking's one definition (owner decision 5). Every active Coordinator is
// paid on the same facts, with the base set for her (owner, 2026-11-28), from
// the day she began: what was sold or renewed before is not hers, and a month
// before it owes her nothing (audit V03-03).
export const coordinatorMonthFacts = async (
  prisma: PrismaClient,
  from: Date,
  until: Date,
): Promise<CoordinatorMonthFacts> => {
  const window = {
    from: boliviaInstant(from, 0),
    until: boliviaInstant(until, 0),
  };
  const [everyCoordinator, settings, firsts, renewals, brought, changedOn] =
    await Promise.all([
      prisma.staffMember.findMany({
        where: {
          role: 'COORDINATOR',
          deletedAt: null,
          account: { disabledAt: null },
        },
        orderBy: { createdAt: 'asc' },
        select: { id: true, createdAt: true },
      }),
      settingsInForce(prisma, window.until),
      readFirstPlans(prisma),
      readPlanRenewals(prisma, from, until),
      prisma.clientAcquisition.findMany({
        where: {
          deletedAt: null,
          channel: 'TRAINER',
          referrerStaffMemberId: { not: null },
        },
        select: { clientId: true },
      }),
      readRoleStartDays(prisma, 'coordinator'),
    ]);
  const startOf = (coordinator: { id: string; createdAt: Date }): Date =>
    changedOn.get(coordinator.id) ?? boliviaDate(coordinator.createdAt);
  const coordinators = everyCoordinator.filter(
    (coordinator) => startOf(coordinator) < until,
  );

  const bases = await salariesInForce(prisma, {
    staffMemberIds: coordinators.map((coordinator) => coordinator.id),
    kind: 'MONTHLY',
    month: from,
  });
  const broughtByTrainer = new Set(brought.map((row) => row.clientId));
  const openingDate = settings?.openingDate ?? from;
  const newClientsFrom = (start: Date) =>
    [...firsts.values()]
      .filter(
        (first) =>
          first.decidedAt >= boliviaInstant(start, 0) &&
          first.decidedAt < window.until,
      )
      .map((first) => ({
        durationDays: first.durationDays,
        classAllowance: first.classAllowance,
        broughtByTrainer: broughtByTrainer.has(first.clientId),
        clientName: first.clientName,
        planName: first.planName,
      }));
  const ownFrom = (start: Date) =>
    start <= from
      ? {}
      : {
          newClients: newClientsFrom(start),
          renewalRatePercent: renewalRateOf(
            renewals.filter((plan) => plan.endsOn >= start),
          ),
        };
  return {
    coordinators: coordinators.map((coordinator) => ({
      staffMemberId: coordinator.id,
      baseCentavos: bases.get(coordinator.id) ?? null,
      ...ownFrom(startOf(coordinator)),
    })),
    startedLater: [...changedOn]
      .filter(([, start]) => start >= until)
      .map(([staffMemberId]) => staffMemberId),
    newClients: newClientsFrom(from),
    renewalRatePercent: renewalRateOf(renewals),
    renewalTargetPercent: renewalTargetPercent(
      {
        months1To6Percent: settings?.renewalTargetMonths1To6Percent ?? 80,
        months7To12Percent: settings?.renewalTargetMonths7To12Percent ?? 85,
        fromMonth13Percent: settings?.renewalTargetFromMonth13Percent ?? 90,
      },
      monthOfOperation(openingDate, from),
    ),
  };
};

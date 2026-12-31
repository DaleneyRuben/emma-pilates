import { randomUUID } from 'node:crypto';
import {
  AuditActorKind,
  AuditOutcome,
  type PrismaClient,
} from '../generated/prisma/client';
import { boliviaDate, boliviaInstant } from '../time/bolivia-time';

type Recomputed = { sessions: number; clientMonths: number };

const nightlyRun = {
  actionCode: 'studio_facts.recomputed',
  targetType: 'studio_facts',
  targetId: null,
} as const;

// STU-001: the facts are recomputed once each Bolivia night. The worker asks
// every few minutes and the audit record of the night answers, so a restart
// neither repeats the run nor skips the one it missed. The record is written
// once the run succeeds: a failed one is tried again at the next pass. Two
// workers overlapping in a deployment may both run it; the result is the same.
export const recomputeStudioFactsOfTheNight = async (
  prisma: PrismaClient,
  { now, recompute }: { now: Date; recompute: () => Promise<Recomputed> },
): Promise<Recomputed> => {
  const done = await prisma.auditRecord.findFirst({
    where: {
      ...nightlyRun,
      occurredAt: { gte: boliviaInstant(boliviaDate(now), 0) },
    },
    select: { id: true },
  });
  if (done !== null) return { sessions: 0, clientMonths: 0 };
  const recomputed = await recompute();
  await prisma.auditRecord.create({
    data: {
      ...nightlyRun,
      outcome: AuditOutcome.SUCCEEDED,
      actorKind: AuditActorKind.WORKER,
      correlationId: randomUUID(),
      occurredAt: now,
      metadata: recomputed,
    },
  });
  return recomputed;
};

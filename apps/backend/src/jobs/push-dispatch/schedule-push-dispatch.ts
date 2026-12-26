import { fromPrisma } from 'pg-boss';
import type { PgBoss, PrismaTransactionLike } from 'pg-boss';
import { PUSH_DISPATCH_QUEUE } from './push-dispatch-job';
import type { PushDispatchJob } from './push-dispatch-job';

export const schedulePushDispatch = async (
  boss: Pick<PgBoss, 'send'>,
  transaction: PrismaTransactionLike,
  job: PushDispatchJob,
): Promise<string> => {
  const jobId = await boss.send(PUSH_DISPATCH_QUEUE, job, {
    db: fromPrisma(transaction),
    singletonKey: `${job.accountId}:${job.businessEventKey}`,
  });

  if (jobId === null) {
    throw new Error('pg-boss did not create the push dispatch job');
  }

  return jobId;
};

export const schedulePushDispatches = async (
  boss: Pick<PgBoss, 'insert'>,
  transaction: PrismaTransactionLike,
  jobs: readonly PushDispatchJob[],
): Promise<void> => {
  if (jobs.length === 0) return;
  const created = await boss.insert(
    PUSH_DISPATCH_QUEUE,
    jobs.map((job) => ({
      data: job,
      singletonKey: `${job.accountId}:${job.businessEventKey}`,
    })),
    { db: fromPrisma(transaction), returnId: true },
  );
  if (created?.length !== jobs.length) {
    throw new Error('pg-boss did not create every push dispatch job');
  }
};

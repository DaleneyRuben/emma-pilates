import type { AuthenticationEmailProcessorDependencies } from './jobs/authentication-email/process-authentication-email';
import { AUTHENTICATION_EMAIL_QUEUE } from './jobs/authentication-email/authentication-email-job';
import {
  registerAuthenticationEmailWorker,
  type AuthenticationEmailWorkerBoss,
} from './jobs/authentication-email/authentication-email-worker';
import { FINALIZE_UPLOAD_QUEUE } from './jobs/finalize-upload/finalize-upload-job';
import {
  registerFinalizeUploadWorker,
  type FinalizeUploadWorkerBoss,
  type FinalizeUploadWorkerDependencies,
} from './jobs/finalize-upload/finalize-upload-worker';
import { PUSH_DISPATCH_QUEUE } from './jobs/push-dispatch/push-dispatch-job';
import {
  registerPushDispatchWorker,
  type PushDispatchWorkerBoss,
  type PushDispatchWorkerDependencies,
} from './notifications/push/push-dispatch-worker';
import type { CheckPushReceiptsResult } from './notifications/push/check-push-receipts';
import {
  startInstalledPgBoss,
  type StartablePgBoss,
} from './jobs/pg-boss-runtime';
import {
  readOldestReadyJobs,
  type SqlExecutor,
} from './jobs/oldest-ready-jobs';
import { findProgressStalls } from './jobs/worker-progress';
import { startWorkerHeartbeat } from './jobs/worker-heartbeat';
import {
  noErrorReporting,
  type ErrorReporter,
} from './monitoring/error-reporting';
import { startSweeps } from './worker-sweeps';

const pendingAccountCleanupIntervalMs = 60 * 60 * 1_000;
const imageUploadCleanupIntervalMs = 60 * 60 * 1_000;
const subscriptionReminderIntervalMs = 60 * 60 * 1_000;
const waitingGuestPassIntervalMs = 60 * 60 * 1_000;
const purchaseIntentExpiryIntervalMs = 5 * 60 * 1_000;
const sessionScheduleIntervalMs = 60 * 60 * 1_000;
const evaluationSlotIntervalMs = 60 * 60 * 1_000;
const evaluationReminderIntervalMs = 60 * 1_000;
const sessionStartCheckIntervalMs = 60 * 1_000;
const retentionSweepIntervalMs = 60 * 60 * 1_000;
const studioFactsIntervalMs = 15 * 60 * 1_000;
const trainerPayDraftIntervalMs = 60 * 60 * 1_000;
const pushReceiptIntervalMs = 5 * 60 * 1_000;
const storeReviewUpkeepIntervalMs = 60 * 60 * 1_000;

type QueueStatsSnapshot = {
  readyCount: number;
  activeCount: number;
  failedCount: number;
};

export interface WorkerBoss extends StartablePgBoss {
  work: AuthenticationEmailWorkerBoss['work'] &
    FinalizeUploadWorkerBoss['work'] &
    PushDispatchWorkerBoss['work'];
  getQueueStats(
    name: string,
    options: { force: true },
  ): Promise<QueueStatsSnapshot[]>;
  getDb(): SqlExecutor;
  stop(options: { graceful: true }): Promise<void>;
}

type WorkerDependencies = {
  boss: WorkerBoss;
  // Null while production has no email provider (EXT-001): the jobs stay
  // queued until one exists.
  authenticationEmail: AuthenticationEmailProcessorDependencies | null;
  finalizeUpload: FinalizeUploadWorkerDependencies;
  pendingAccountCleanup: {
    execute(): Promise<{ cleaned: number }>;
  };
  imageUploadCleanup: {
    execute(): Promise<{ cleaned: number }>;
  };
  subscriptionReminders: {
    execute(): Promise<{ reminded: number }>;
  };
  waitingGuestPasses: {
    execute(): Promise<{ opened: number }>;
  };
  hostRewards: {
    execute(): Promise<{ rewarded: number }>;
  };
  founderMemberships: {
    execute(): Promise<{ ended: number }>;
  };
  first90Days: {
    execute(): Promise<{ messages: number; alerts: number }>;
  };
  purchaseIntentExpiry: {
    execute(): Promise<{ expired: number }>;
  };
  sessionSchedules: {
    execute(): Promise<{ schedules: number; created: number; skipped: number }>;
  };
  evaluationSlots: {
    execute(): Promise<{ blocks: number; created: number; skipped: number }>;
  };
  evaluationReminders: {
    execute(): Promise<{ sent: number }>;
  };
  expiringEvaluationPayments: {
    execute(): Promise<{ sent: number }>;
  };
  classReminders: {
    execute(): Promise<{ sent: number }>;
  };
  purchaseReminders: {
    execute(): Promise<{ sent: number }>;
  };
  minimumBookingsChecks: {
    execute(): Promise<{ checked: number; cancelled: number }>;
  };
  windowCloseSnapshots: {
    execute(): Promise<{ recorded: number }>;
  };
  attendanceReminders: {
    execute(): Promise<{ sent: number }>;
  };
  presaleStarted: {
    execute(): Promise<{ sent: number }>;
  };
  startedSessionWaitlists: {
    execute(): Promise<{ closed: number }>;
  };
  pushDispatch: Pick<PushDispatchWorkerDependencies, 'dispatch'>;
  pushReceipts: {
    execute(): Promise<CheckPushReceiptsResult>;
  };
  studioFacts: {
    execute(): Promise<{ sessions: number; clientMonths: number }>;
  };
  trainerPayDrafts: {
    execute(): Promise<{ drafted: number }>;
  };
  storeReviewUpkeep: {
    execute(): Promise<{ reviewBranch: boolean }>;
  };
  retentionSweeps: {
    execute(): Promise<{
      idempotencyRecords: number;
      authenticationSessions: number;
      throttleEvents: number;
      notifications: number;
    }>;
  };
  serviceVersion: string;
  emit(record: unknown): void;
  errorReporter?: ErrorReporter;
  pingHeartbeat?: () => Promise<void>;
};

export const startWorker = async (
  dependencies: WorkerDependencies,
): Promise<() => Promise<void>> => {
  const errorReporter = dependencies.errorReporter ?? noErrorReporting;
  await startInstalledPgBoss(dependencies.boss);
  if (dependencies.authenticationEmail === null) {
    dependencies.emit({
      event: 'authentication_email_disabled',
      serviceVersion: dependencies.serviceVersion,
    });
  } else {
    await registerAuthenticationEmailWorker(dependencies.boss, {
      ...dependencies.authenticationEmail,
      reportError: (error, context) => errorReporter.report(error, context),
    });
  }
  await registerFinalizeUploadWorker(dependencies.boss, {
    process: (job) => dependencies.finalizeUpload.process(job),
    reportError: (error, context) => errorReporter.report(error, context),
  });
  await registerPushDispatchWorker(dependencies.boss, {
    dispatch: (job) => dependencies.pushDispatch.dispatch(job),
    reportError: (error, context) => errorReporter.report(error, context),
  });
  const sweeps = await startSweeps(
    [
      {
        intervalMs: pendingAccountCleanupIntervalMs,
        steps: [
          {
            job: 'pending_account_cleanup',
            execute: () => dependencies.pendingAccountCleanup.execute(),
          },
        ],
      },
      {
        intervalMs: imageUploadCleanupIntervalMs,
        steps: [
          {
            job: 'image_upload_cleanup',
            execute: () => dependencies.imageUploadCleanup.execute(),
          },
        ],
      },
      {
        intervalMs: subscriptionReminderIntervalMs,
        steps: [
          {
            job: 'subscription_reminders',
            execute: () => dependencies.subscriptionReminders.execute(),
          },
          {
            job: 'founder_memberships',
            execute: () => dependencies.founderMemberships.execute(),
          },
        ],
      },
      {
        intervalMs: subscriptionReminderIntervalMs,
        steps: [
          {
            job: 'first_90_days',
            execute: () => dependencies.first90Days.execute(),
          },
        ],
      },
      // Booking ADR-0021: a friend's free class opens on the first day of the
      // host's Plan, at most an hour after midnight.
      {
        intervalMs: waitingGuestPassIntervalMs,
        steps: [
          {
            job: 'waiting_guest_passes',
            execute: () => dependencies.waitingGuestPasses.execute(),
          },
          // The host's class when her friend paid before activating.
          {
            job: 'host_rewards',
            execute: () => dependencies.hostRewards.execute(),
          },
        ],
      },
      {
        intervalMs: purchaseIntentExpiryIntervalMs,
        steps: [
          {
            job: 'purchase_intent_expiry',
            execute: () => dependencies.purchaseIntentExpiry.execute(),
          },
          // Booking ADR-0020: «Te falta un paso», before it expires.
          {
            job: 'purchase_reminders',
            execute: () => dependencies.purchaseReminders.execute(),
          },
        ],
      },
      // The Session horizon moves only at Bolivia midnight, so an hourly pass
      // keeps it filled (ADR-0059).
      {
        intervalMs: sessionScheduleIntervalMs,
        steps: [
          {
            job: 'session_materialization',
            execute: () => dependencies.sessionSchedules.execute(),
          },
        ],
      },
      // Block commands materialize synchronously, so an hourly pass is enough
      // (ADR-0059); reminders are swept every minute so each is at most a
      // minute late (ADR-0058).
      {
        intervalMs: evaluationSlotIntervalMs,
        steps: [
          {
            job: 'evaluation_slot_materialization',
            execute: () => dependencies.evaluationSlots.execute(),
          },
        ],
      },
      {
        intervalMs: evaluationReminderIntervalMs,
        steps: [
          {
            job: 'evaluation_reminders',
            execute: () => dependencies.evaluationReminders.execute(),
          },
          // V07-04: after the holds are released, and apart, so a reminder
          // that fails never silences it.
          {
            job: 'expiring_evaluation_payments',
            execute: () => dependencies.expiringEvaluationPayments.execute(),
          },
          {
            job: 'class_reminders',
            execute: () => dependencies.classReminders.execute(),
          },
        ],
      },
      // The one-time Minimum Bookings check, the window-close snapshot, and
      // the Session-start Waitlist closure are each swept every minute
      // (ADR-0058, booking ADR-0007). The check runs first so one the worker
      // missed settles before its Session is snapshotted or its Waitlist
      // closes, and a Session it cancels gets no snapshot.
      {
        intervalMs: sessionStartCheckIntervalMs,
        steps: [
          {
            job: 'minimum_bookings_check',
            execute: () => dependencies.minimumBookingsChecks.execute(),
          },
          {
            job: 'window_close_snapshot',
            execute: () => dependencies.windowCloseSnapshots.execute(),
          },
          {
            job: 'started_waitlist_closure',
            execute: () => dependencies.startedSessionWaitlists.execute(),
          },
          // Staff usability 1.1: «Falta tomar asistencia», 30 minutes after
          // a taught Session ends without Attendance.
          {
            job: 'attendance_reminders',
            execute: () => dependencies.attendanceReminders.execute(),
          },
          // Follow-up 338b: «¡Empezó la preventa…!» once a Plan is visible.
          {
            job: 'presale_started',
            execute: () => dependencies.presaleStarted.execute(),
          },
        ],
      },
      // Expo keeps receipts for a day and has most within fifteen minutes
      // (NOT-002).
      {
        intervalMs: pushReceiptIntervalMs,
        steps: [
          {
            job: 'push_receipts',
            execute: () => dependencies.pushReceipts.execute(),
          },
        ],
      },
      // Studio facts recompute the current Bolivia month once a night
      // (STU-001): each pass asks whether tonight's run is done.
      {
        intervalMs: studioFactsIntervalMs,
        steps: [
          {
            job: 'studio_facts',
            execute: () => dependencies.studioFacts.execute(),
          },
        ],
      },
      // Trainer and Coordinator statements for the previous month and the
      // current one (BKO-006, BKO-007). Hourly is enough: approval pays.
      {
        intervalMs: trainerPayDraftIntervalMs,
        steps: [
          {
            job: 'trainer_pay_draft',
            execute: () => dependencies.trainerPayDrafts.execute(),
          },
        ],
      },
      // The hidden review Branch keeps 14 days of classes, slots and people
      // ahead (AFT-039); hourly follows the Booking Window past midnight.
      {
        intervalMs: storeReviewUpkeepIntervalMs,
        steps: [
          {
            job: 'store_review_upkeep',
            execute: () => dependencies.storeReviewUpkeep.execute(),
          },
        ],
      },
      // Housekeeping for rows past their provisional retention (BE-008);
      // hourly keeps each batch small.
      {
        intervalMs: retentionSweepIntervalMs,
        steps: [
          {
            job: 'retention_sweep',
            execute: () => dependencies.retentionSweeps.execute(),
          },
        ],
      },
    ],
    {
      serviceVersion: dependencies.serviceVersion,
      emit: (record) => dependencies.emit(record),
      reportError: (error, context) => errorReporter.report(error, context),
    },
  );

  const getQueueCounts = async (queue: string) => {
    const snapshots = await dependencies.boss.getQueueStats(queue, {
      force: true,
    });
    const latest = snapshots.at(-1);

    return {
      ready: latest?.readyCount ?? 0,
      active: latest?.activeCount ?? 0,
      failed: latest?.failedCount ?? 0,
    };
  };

  // The authentication email queue fills on purpose while email is disabled.
  const watchedQueues =
    dependencies.authenticationEmail === null
      ? [FINALIZE_UPLOAD_QUEUE, PUSH_DISPATCH_QUEUE]
      : [
          FINALIZE_UPLOAD_QUEUE,
          PUSH_DISPATCH_QUEUE,
          AUTHENTICATION_EMAIL_QUEUE,
        ];

  const stopHeartbeat = startWorkerHeartbeat({
    serviceVersion: dependencies.serviceVersion,
    getAuthenticationEmailCounts: () =>
      getQueueCounts(AUTHENTICATION_EMAIL_QUEUE),
    getFinalizeUploadCounts: () => getQueueCounts(FINALIZE_UPLOAD_QUEUE),
    findStalls: async () =>
      findProgressStalls({
        now: new Date(),
        oldestReadyJobs: await readOldestReadyJobs(
          dependencies.boss.getDb(),
          watchedQueues,
        ),
        sweeps: sweeps.progress(),
      }),
    emit: (record) => dependencies.emit(record),
    ping: dependencies.pingHeartbeat,
  });

  return async () => {
    sweeps.stop();
    stopHeartbeat();
    await dependencies.boss.stop({ graceful: true });
  };
};

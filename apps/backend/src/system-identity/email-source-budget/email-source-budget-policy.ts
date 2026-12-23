import {
  type RollingLimit,
  rollingBudgetWaitSeconds,
} from '../security/rolling-budget';

/** Registration, resend, and correction share one budget; recovery has its own. */
export type EmailBudgetGroup = 'verification' | 'password_recovery';

export type EmailSourceEvents = {
  /** Null when the request carried no valid client identifier. */
  client: readonly Date[] | null;
  network: readonly Date[];
};

const quarterHourMilliseconds = 15 * 60 * 1_000;
export const emailSourceDayMilliseconds = 24 * 60 * 60 * 1_000;

const lane = (perQuarterHour: number, perDay: number): RollingLimit[] => [
  { windowMilliseconds: quarterHourMilliseconds, allowed: perQuarterHour },
  { windowMilliseconds: emailSourceDayMilliseconds, allowed: perDay },
];

// BE-012 S3/S4: the network lane is looser than the client lane, because
// carrier NAT and the studio Wi-Fi put many people behind one address. For
// recovery it is five times looser. For verification it lets 150 people sign
// up on the studio Wi-Fi within an hour (presale, 2026-12-23): all of them in
// one quarter of an hour, and up to four emails each in the day. One person
// still meets the client lane, and one address its own limit of 1 a minute,
// 5 an hour and 10 a day.
const budgets: Record<
  EmailBudgetGroup,
  { client: RollingLimit[]; network: RollingLimit[] }
> = {
  verification: { client: lane(10, 30), network: lane(150, 600) },
  password_recovery: { client: lane(5, 10), network: lane(25, 100) },
};

/** Seconds until the source may make another request, or 0. */
export const emailSourceWaitSeconds = (
  group: EmailBudgetGroup,
  events: EmailSourceEvents,
  now: Date,
): number =>
  Math.max(
    events.client === null
      ? 0
      : rollingBudgetWaitSeconds(events.client, now, budgets[group].client),
    rollingBudgetWaitSeconds(events.network, now, budgets[group].network),
  );

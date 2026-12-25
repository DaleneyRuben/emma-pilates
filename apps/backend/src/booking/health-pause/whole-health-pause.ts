import type { Prisma } from '../../generated/prisma/client';
import { addCivilDays } from '../../time/bolivia-time';
import type { CivilRange } from '../studio-closures/closed-days';
import { joinPauses } from './join-pauses';
import { familyOf, readSplits, type Split } from './pause-halves';

export type WholePauseState = 'scheduled' | 'active' | 'ended' | 'removed';

export type PauseHalf = {
  id: string;
  startsOn: Date;
  endsOn: Date;
  planName: string;
  planEndsOnBefore: Date;
  /** As the plan is now: another half may have moved it since. */
  planEndsOn: Date;
};

export type WholePause = {
  /** The same for every row that came from this pause. */
  id: string;
  state: WholePauseState;
  startsOn: Date;
  endsOn: Date;
  canBookFrom: Date;
  /** First to last, each with its own plan. */
  halves: PauseHalf[];
};

type Row = PauseHalf & {
  deletedAt: Date | null;
  /** The dates each of its changes left, oldest first; null once removed. */
  history: readonly { changedAt: Date; dates: CivilRange | null }[];
};

export const pauseStateOf = (
  row: CivilRange & { deletedAt: Date | null },
  today: Date,
): WholePauseState => {
  if (row.deletedAt !== null) return 'removed';
  if (row.endsOn < today) return 'ended';
  return row.startsOn > today ? 'scheduled' : 'active';
};

/** The rows that were one pause with this one just before it was taken off. */
const oneWith = (gone: Row, family: readonly Row[]): Row[] => {
  const before = family.flatMap((row) => {
    const dates = row.history.findLast(
      ({ changedAt }) => changedAt < gone.deletedAt!,
    )?.dates;
    return dates == null ? [] : [{ row, ...dates }];
  });
  const own = before.find(({ row }) => row === gone);
  if (own === undefined) return [gone];
  const whole = joinPauses(before).find(
    ({ startsOn, endsOn }) =>
      startsOn <= own.startsOn && own.startsOn <= endsOn,
  )!;
  return before
    .filter(
      ({ startsOn }) => whole.startsOn <= startsOn && startsOn <= whole.endsOn,
    )
    .sort((one, other) => +one.startsOn - +other.startsOn)
    .map(({ row }) => row);
};

const leftTogether = (one: Row, other: Row): boolean =>
  one.deletedAt !== null &&
  other.deletedAt !== null &&
  +one.deletedAt === +other.deletedAt;

const wholeOf = (halves: readonly Row[], today: Date): WholePause => {
  const [first] = halves;
  const endsOn = new Date(Math.max(...halves.map((half) => +half.endsOn)));
  const dates = { startsOn: first.startsOn, endsOn };
  return {
    id: first.id,
    state: pauseStateOf({ ...dates, deletedAt: first.deletedAt }, today),
    ...dates,
    canBookFrom: addCivilDays(endsOn, 1),
    halves: halves.map((row) => ({
      id: row.id,
      startsOn: row.startsOn,
      endsOn: row.endsOn,
      planName: row.planName,
      planEndsOnBefore: row.planEndsOnBefore,
      planEndsOn: row.planEndsOn,
    })),
  };
};

/**
 * The pause each split row belongs to. Halves changed apart until days open
 * between them are two pauses again. A half that was taken off stays with what
 * it was one pause with at that moment, whatever was changed later.
 */
export const wholePausesOf = (
  rows: readonly Row[],
  splits: readonly Split[],
  today: Date,
): Map<string, WholePause> => {
  const found = new Map<string, WholePause>();
  const ordered = [...rows].sort(
    (one, other) => one.startsOn.getTime() - other.startsOn.getTime(),
  );
  for (const { id } of ordered) {
    if (found.has(id)) continue;
    const ids = familyOf(id, splits);
    if (ids.size === 1) continue;
    const family = ordered.filter((row) => ids.has(row.id));
    const say = (halves: readonly Row[]) => {
      const whole = wholeOf(halves, today);
      for (const row of halves) found.set(row.id, whole);
    };
    const live = family.filter((row) => row.deletedAt === null);
    for (const { startsOn, endsOn } of joinPauses(live)) {
      say(
        live.filter(
          (row) => startsOn <= row.startsOn && row.startsOn <= endsOn,
        ),
      );
    }
    // Last taken off first, so what each one was with has its pause by then.
    const gone = family
      .filter((row) => row.deletedAt !== null)
      .sort((one, other) => +other.deletedAt! - +one.deletedAt!);
    for (const row of gone) {
      if (found.has(row.id)) continue;
      const pause = oneWith(row, family);
      const stayed = pause.filter((other) => !leftTogether(row, other));
      if (stayed.length === 0) {
        say(pause);
        continue;
      }
      const eve = pause
        .slice(0, pause.indexOf(row))
        .findLast((other) => stayed.includes(other));
      found.set(row.id, found.get((eve ?? stayed[0]).id)!);
    }
  }
  return found;
};

/** By row; a pause no renewal split is not in it. */
export const readWholePauses = async (
  reader: Pick<Prisma.TransactionClient, 'healthPause' | 'auditRecord'>,
  clientIds: readonly string[],
  today: Date,
): Promise<Map<string, WholePause>> => {
  const rows = await reader.healthPause.findMany({
    where: { clientId: { in: [...new Set(clientIds)] } },
    select: {
      id: true,
      startsOn: true,
      endsOn: true,
      deletedAt: true,
      subscription: { select: { planNameSnapshot: true, endsOn: true } },
      changes: {
        orderBy: { changedAt: 'asc' },
        select: {
          changedAt: true,
          startsOnAfter: true,
          endsOnAfter: true,
          planEndsOnBefore: true,
        },
      },
    },
  });
  if (rows.length < 2) return new Map();
  return wholePausesOf(
    rows.map(({ subscription, changes, ...row }) => ({
      ...row,
      planName: subscription.planNameSnapshot,
      planEndsOnBefore: changes[0].planEndsOnBefore,
      planEndsOn: subscription.endsOn,
      history: changes.map(({ changedAt, startsOnAfter, endsOnAfter }) => ({
        changedAt,
        dates:
          startsOnAfter === null || endsOnAfter === null
            ? null
            : { startsOn: startsOnAfter, endsOn: endsOnAfter },
      })),
    })),
    await readSplits(
      reader,
      rows.map(({ id }) => id),
    ),
    today,
  );
};

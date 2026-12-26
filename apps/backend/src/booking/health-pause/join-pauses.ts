import { addCivilDays } from '../../time/bolivia-time';
import type { CivilRange } from '../studio-closures/closed-days';

/**
 * Pauses with no day between them, joined. A renewal that begins inside one
 * leaves it in two rows (booking ADR-0005), and she is away once.
 */
export const joinPauses = (pauses: readonly CivilRange[]): CivilRange[] => {
  const joined: CivilRange[] = [];
  for (const { startsOn, endsOn } of [...pauses].sort(
    (one, other) => one.startsOn.getTime() - other.startsOn.getTime(),
  )) {
    const last = joined.at(-1);
    if (last === undefined || startsOn > addCivilDays(last.endsOn, 1)) {
      joined.push({ startsOn, endsOn });
    } else if (endsOn > last.endsOn) {
      last.endsOn = endsOn;
    }
  }
  return joined;
};

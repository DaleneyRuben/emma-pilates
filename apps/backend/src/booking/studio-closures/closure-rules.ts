import { boliviaDate } from '../../time/bolivia-time';
import { materializationHorizon } from '../materialization-horizon';
import type { CivilRange } from './closed-days';
import { StudioClosureError } from './studio-closure-errors';
import type { ClosureReason } from './studio-closure.dto';

const customReasonLetters = 40;

/** From today, and only days whose classes may already be on the schedule. */
export const assertClosureDates = (
  { startsOn, endsOn }: CivilRange,
  now: Date,
): void => {
  if (endsOn < startsOn) throw new StudioClosureError('studio_closure_invalid');
  const today = boliviaDate(now);
  if (startsOn < today) throw new StudioClosureError('studio_closure_in_past');
  if (endsOn > materializationHorizon(today).through) {
    throw new StudioClosureError('studio_closure_too_far');
  }
};

/** What was typed goes with «Otro motivo», and only with it. */
export const closureReasonOf = (
  reason: ClosureReason,
  customReason: string | null,
): string | null => {
  const typed = customReason?.trim() ?? '';
  if (reason !== 'other') {
    if (typed !== '') throw new StudioClosureError('studio_closure_invalid');
    return null;
  }
  const letters = [...typed].length;
  if (letters === 0 || letters > customReasonLetters) {
    throw new StudioClosureError('studio_closure_reason_required');
  }
  return typed;
};

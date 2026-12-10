import {
  assertAttendanceMarkable,
  attendanceOf,
  attendanceWrite,
} from './evaluation-attendance';

// BG-5, owner decision OQ-10 (b, 2026-12-10): «Asistió» is stored apart from
// «Faltó», from the start time on and with no time limit.
describe('evaluation attendance', () => {
  const now = new Date('2026-09-28T14:00:00.000Z');
  const attendedAt = new Date('2026-09-28T13:10:00.000Z');

  it('reads attended, no-show, or unmarked from the stored row', () => {
    expect(attendanceOf({ state: 'BOOKED', attendedAt })).toBe('attended');
    expect(attendanceOf({ state: 'NO_SHOW', attendedAt: null })).toBe(
      'no_show',
    );
    expect(attendanceOf({ state: 'BOOKED', attendedAt: null })).toBeNull();
    expect(attendanceOf({ state: 'CANCELLED', attendedAt: null })).toBeNull();
  });

  it('writes each mark as a state and an attended instant', () => {
    expect(attendanceWrite('attended', now)).toEqual({
      state: 'BOOKED',
      attendedAt: now,
    });
    expect(attendanceWrite('no_show', now)).toEqual({
      state: 'NO_SHOW',
      attendedAt: null,
    });
    expect(attendanceWrite(null, now)).toEqual({
      state: 'BOOKED',
      attendedAt: null,
    });
  });

  const evaluation = {
    state: 'BOOKED' as const,
    slotReleasedAt: null,
    startsAt: new Date('2026-09-28T13:00:00.000Z'),
  };
  const codeOf = (work: () => void): string | undefined => {
    try {
      work();
      return undefined;
    } catch (error) {
      return (error as { code?: string }).code;
    }
  };

  it('allows a mark from the start time on, with no time limit', () => {
    expect(codeOf(() => assertAttendanceMarkable(evaluation, now))).toBe(
      undefined,
    );
    expect(
      codeOf(() =>
        assertAttendanceMarkable(evaluation, evaluation.startsAt),
      ),
    ).toBe(undefined);
    expect(
      codeOf(() =>
        assertAttendanceMarkable(
          evaluation,
          new Date('2027-03-01T12:00:00.000Z'),
        ),
      ),
    ).toBe(undefined);
    expect(
      codeOf(() =>
        assertAttendanceMarkable(
          { ...evaluation, state: 'NO_SHOW' },
          now,
        ),
      ),
    ).toBe(undefined);
  });

  it('refuses before the start, on a cancelled or a released Evaluation', () => {
    expect(
      codeOf(() =>
        assertAttendanceMarkable(
          evaluation,
          new Date('2026-09-28T12:59:59.000Z'),
        ),
      ),
    ).toBe('evaluation_started');
    expect(
      codeOf(() =>
        assertAttendanceMarkable({ ...evaluation, state: 'CANCELLED' }, now),
      ),
    ).toBe('evaluation_not_booked');
    expect(
      codeOf(() =>
        assertAttendanceMarkable({ ...evaluation, slotReleasedAt: now }, now),
      ),
    ).toBe('evaluation_not_booked');
  });
});

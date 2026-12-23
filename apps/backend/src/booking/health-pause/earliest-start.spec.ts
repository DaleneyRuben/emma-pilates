import {
  earliestStartFor,
  requireStartWithinReach,
  type HealthPauseRole,
} from './earliest-start';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
// 22:00 of November 27 in La Paz: already the 28th in UTC.
const now = new Date('2026-11-28T02:00:00.000Z');

describe('how far back a health pause may start', () => {
  const attempt =
    (role: HealthPauseRole, startsOn: string, currentStartsOn?: string) => () =>
      requireStartWithinReach({
        role,
        startsOn: day(startsOn),
        currentStartsOn:
          currentStartsOn === undefined ? null : day(currentStartsOn),
        now,
      });
  const tooEarly = expect.objectContaining({
    code: 'health_pause_starts_too_early',
    message: 'Antes del lun 28 sep, solo la administradora puede empezarla.',
  }) as Error;

  it('is sixty Bolivia days for the Coordinator, and open for the Administrator', () => {
    expect(earliestStartFor('coordinator', now)).toEqual(day('2026-09-28'));
    expect(earliestStartFor('administrator', now)).toBeNull();
    expect(attempt('coordinator', '2026-09-28')).not.toThrow();
    expect(attempt('coordinator', '2026-09-27')).toThrow(tooEarly);
    expect(attempt('administrator', '2026-01-01')).not.toThrow();
  });

  it('leaves an older first day as it is for the Coordinator', () => {
    expect(attempt('coordinator', '2026-09-01', '2026-09-01')).not.toThrow();
    expect(attempt('coordinator', '2026-10-01', '2026-09-01')).toThrow(
      tooEarly,
    );
    expect(attempt('coordinator', '2026-09-01', '2026-10-01')).toThrow(
      tooEarly,
    );
  });
});

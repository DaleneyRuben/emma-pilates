import { attendanceReminderNotice } from './attendance-reminder';

describe('attendance reminder notice', () => {
  it('tells the Trainer in one short line which class still needs attendance', () => {
    expect(
      attendanceReminderNotice({
        accountId: 'account-1',
        sessionId: 'session-1',
        classTypeName: 'Mat Pilates',
        branchName: 'Achumani',
        startsAt: new Date('2026-11-26T22:00:00.000Z'),
        occurredAt: new Date('2026-11-26T23:30:00.000Z'),
      }),
    ).toEqual({
      accountId: 'account-1',
      category: 'reminder',
      type: 'attendance_reminder',
      businessEventKey: 'attendance-reminder:session-1',
      title: 'Falta tomar asistencia',
      message: 'Mat Pilates de hoy, 18:00 · Achumani.',
      destination: { type: 'trainer_schedule', id: 'session-1' },
      occurredAt: new Date('2026-11-26T23:30:00.000Z'),
    });
  });

  // OQ-8: «de hoy» only on the class's own Bolivia day.
  it('names the day when the reminder arrives after it', () => {
    expect(
      attendanceReminderNotice({
        accountId: 'account-1',
        sessionId: 'session-1',
        classTypeName: 'Mat Pilates',
        branchName: 'Achumani',
        // Friday 22:30 in Bolivia; the reminder lands after midnight.
        startsAt: new Date('2026-11-28T02:30:00.000Z'),
        occurredAt: new Date('2026-11-28T04:10:00.000Z'),
      }).message,
    ).toBe('Mat Pilates del vie 27 nov, 22:30 · Achumani.');
  });
});

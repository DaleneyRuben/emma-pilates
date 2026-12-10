import { attendanceReminderNotice } from './attendance-reminder';

describe('attendance reminder notice', () => {
  it('tells the Trainer in one short line which class still needs attendance', () => {
    expect(
      attendanceReminderNotice({
        accountId: 'account-1',
        sessionId: 'session-1',
        classTypeName: 'Mat Pilates',
        startsAt: new Date('2026-11-26T22:00:00.000Z'),
        occurredAt: new Date('2026-11-26T23:30:00.000Z'),
      }),
    ).toEqual({
      accountId: 'account-1',
      category: 'reminder',
      type: 'attendance_reminder',
      businessEventKey: 'attendance-reminder:session-1',
      title: 'Falta tomar asistencia',
      message: 'Falta tomar asistencia de Mat Pilates del jue 26 nov, 18:00.',
      destination: { type: 'trainer_schedule', id: 'session-1' },
      occurredAt: new Date('2026-11-26T23:30:00.000Z'),
    });
  });
});

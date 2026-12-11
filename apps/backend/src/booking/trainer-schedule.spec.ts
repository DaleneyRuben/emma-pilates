import {
  listTrainerPendingAttendance,
  listTrainerSchedule,
} from './trainer-schedule';

describe('listTrainerSchedule', () => {
  const on = new Date('2026-09-10T00:00:00.000Z');

  it('returns only the authenticated Trainer’s Sessions for the selected day', async () => {
    const findSessions = jest.fn().mockResolvedValue([
      {
        sessionId: 'session-id',
        classTypeName: 'Reformer Pilates',
        branchName: 'Sucursal Centro',
        startsAt: new Date('2026-09-10T13:00:00.000Z'),
        endsAt: new Date('2026-09-10T14:00:00.000Z'),
        capacity: 8,
        bookedCount: 6,
      },
    ]);

    await expect(
      listTrainerSchedule(
        { on, includeCancelled: true },
        {
          principal: {
            accountId: 'trainer-account-id',
            authenticationSessionId: 'authentication-session-id',
            identity: {
              kind: 'staff',
              staffMemberId: 'trainer-id',
              role: 'trainer',
              branchIds: ['branch-id'],
            },
          },
          findSessions,
        },
      ),
    ).resolves.toEqual([
      {
        sessionId: 'session-id',
        classTypeName: 'Reformer Pilates',
        branchName: 'Sucursal Centro',
        startsAt: new Date('2026-09-10T13:00:00.000Z'),
        endsAt: new Date('2026-09-10T14:00:00.000Z'),
        capacity: 8,
        bookedCount: 6,
      },
    ]);

    expect(findSessions).toHaveBeenCalledWith({
      trainerStaffMemberId: 'trainer-id',
      on,
      includeCancelled: true,
    });
  });

  it('denies a Client access to a Trainer schedule', async () => {
    await expect(
      listTrainerSchedule(
        { on, includeCancelled: true },
        {
          principal: {
            accountId: 'client-account-id',
            authenticationSessionId: 'authentication-session-id',
            identity: { kind: 'client', clientId: 'client-id' },
          },
          findSessions: jest.fn(),
        },
      ),
    ).rejects.toThrow('Booking access is denied');
  });
});

describe('listTrainerPendingAttendance', () => {
  it('asks only for the authenticated Trainer’s earlier pending classes', async () => {
    const findPending = jest.fn().mockResolvedValue([]);

    await expect(
      listTrainerPendingAttendance({
        principal: {
          accountId: 'trainer-account-id',
          authenticationSessionId: 'authentication-session-id',
          identity: {
            kind: 'staff',
            staffMemberId: 'trainer-id',
            role: 'trainer',
            branchIds: ['branch-id'],
          },
        },
        findPending,
      }),
    ).resolves.toEqual([]);
    expect(findPending).toHaveBeenCalledWith({
      trainerStaffMemberId: 'trainer-id',
    });
  });

  it('denies anyone but a Trainer', async () => {
    await expect(
      listTrainerPendingAttendance({
        principal: {
          accountId: 'client-account-id',
          authenticationSessionId: 'authentication-session-id',
          identity: { kind: 'client', clientId: 'client-id' },
        },
        findPending: jest.fn(),
      }),
    ).rejects.toThrow('Booking access is denied');
  });
});

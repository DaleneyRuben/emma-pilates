import { listClassHistory } from './class-history';

const principal = {
  accountId: 'account-id',
  authenticationSessionId: 'authentication-session-id',
  identity: { kind: 'client' as const, clientId: 'client-id' },
};
const entry = {
  bookingId: 'booking-id',
  sessionId: 'session-id',
  classTypeName: 'Reformer Pilates',
  trainerName: 'Emma Vargas',
  trainerPhoto: null,
  branchName: 'Centro',
  startsAt: new Date('2026-08-20T11:00:00.000Z'),
  endsAt: new Date('2026-08-20T11:50:00.000Z'),
  outcome: 'attended' as const,
};

describe('listClassHistory', () => {
  it('returns attended Bookings with their Session facts only for the authenticated Client', async () => {
    const findClassHistory = jest.fn().mockResolvedValue([entry]);

    await expect(
      listClassHistory(principal, { findClassHistory }),
    ).resolves.toEqual([entry]);

    expect(findClassHistory).toHaveBeenCalledWith('client-id', {
      includeAbsences: false,
    });
  });

  // Item 11 (owner): a no-show also used a class, so a new app asks for them too.
  it('adds the no-shows when the app asks for them', async () => {
    const absent = { ...entry, bookingId: 'absent-id', outcome: 'absent' };
    const findClassHistory = jest.fn().mockResolvedValue([entry, absent]);

    await expect(
      listClassHistory(
        principal,
        { findClassHistory },
        { includeAbsences: true },
      ),
    ).resolves.toEqual([entry, absent]);

    expect(findClassHistory).toHaveBeenCalledWith('client-id', {
      includeAbsences: true,
    });
  });
});

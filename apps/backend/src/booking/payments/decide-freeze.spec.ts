import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { decideFreeze } from './decide-freeze';

const staff = (
  role:
    'assistant' | 'administrator' | 'trainer' | 'nutritionist' | 'coordinator',
): AuthenticatedPrincipal => ({
  accountId: `${role}-account`,
  authenticationSessionId: 'authentication-session-id',
  identity: {
    kind: 'staff',
    staffMemberId: `${role}-id`,
    role,
    branchIds:
      role === 'administrator' || role === 'coordinator'
        ? []
        : ['branch-centro'],
  },
});

const client: AuthenticatedPrincipal = {
  accountId: 'client-account',
  authenticationSessionId: 'authentication-session-id',
  identity: { kind: 'client', clientId: 'client-id' },
};

const freeze = {
  id: 'freeze-1',
  clientAccountId: 'client-account',
  subscriptionId: 'subscription-1',
  state: 'requested' as const,
  startsOn: new Date('2026-11-01T00:00:00.000Z'),
  endsOn: new Date('2026-11-10T00:00:00.000Z'),
};

const approved = (planEndsOn: string, cancelled = 0) =>
  jest.fn().mockResolvedValue({
    cancelled,
    planEndsOn: new Date(`${planEndsOn}T00:00:00.000Z`),
  });

describe('decideFreeze', () => {
  // Audit finding 4-18: closed days inside the Freeze give the plan nothing,
  // so the end she reads is the one saved, not a count of calendar days.
  it('tells the end the plan was given when it closed days', async () => {
    const record = jest.fn().mockResolvedValue(undefined);
    await decideFreeze(
      { freezeId: freeze.id, decision: 'approved' },
      {
        principal: staff('administrator'),
        loadFreeze: jest.fn().mockResolvedValue(freeze),
        approve: approved('2027-02-06'),
        refuse: jest.fn(),
        record,
        now: () => new Date('2026-10-23T15:00:00.000Z'),
      },
    );
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Del 1 al 10 nov: tu plan ahora vence el 6 feb.',
      }),
    );
  });

  it('lets an Administrator approve and tells the Client', async () => {
    const record = jest.fn().mockResolvedValue(undefined);
    const approve = approved('2027-02-09');

    await expect(
      decideFreeze(
        { freezeId: freeze.id, decision: 'approved' },
        {
          principal: staff('administrator'),
          loadFreeze: jest.fn().mockResolvedValue(freeze),
          approve,
          refuse: jest.fn(),
          record,
          now: () => new Date('2026-10-23T15:00:00.000Z'),
        },
      ),
    ).resolves.toEqual({ state: 'approved' });

    expect(approve).toHaveBeenCalledWith({
      freezeId: freeze.id,
      decidedByAccountId: 'administrator-account',
      decidedAt: new Date('2026-10-23T15:00:00.000Z'),
    });
    expect(record).toHaveBeenCalledWith({
      accountId: 'client-account',
      category: 'subscription_payment',
      type: 'freeze_approved',
      businessEventKey: 'freeze-decided:freeze-1',
      title: 'Pausa aprobada',
      // Walkthrough finding 53: the dates in words and the new end, never an
      // ISO date, and no «está en pausa» before the Freeze starts.
      message: 'Del 1 al 10 nov: tu plan ahora vence el 9 feb.',
      destination: { type: 'subscription', id: 'subscription-1' },
      occurredAt: new Date('2026-10-23T15:00:00.000Z'),
    });
  });

  // ADR-0108: the Coordinator decides freezes too; no money is involved.
  it('lets the Coordinator refuse', async () => {
    const refuse = jest.fn().mockResolvedValue(undefined);

    await expect(
      decideFreeze(
        { freezeId: freeze.id, decision: 'refused' },
        {
          principal: staff('coordinator'),
          loadFreeze: jest.fn().mockResolvedValue(freeze),
          approve: jest.fn(),
          refuse,
          record: jest.fn().mockResolvedValue(undefined),
          now: () => new Date('2026-10-23T15:00:00.000Z'),
        },
      ),
    ).resolves.toEqual({ state: 'refused' });
    expect(refuse).toHaveBeenCalledWith(
      expect.objectContaining({ decidedByAccountId: 'coordinator-account' }),
    );
  });

  it('refuses an Assistant, a Trainer, a Nutritionist, and a Client', async () => {
    const loadFreeze = jest.fn();
    for (const principal of [
      staff('assistant'),
      staff('trainer'),
      staff('nutritionist'),
      client,
    ]) {
      await expect(
        decideFreeze(
          { freezeId: freeze.id, decision: 'approved' },
          {
            principal,
            loadFreeze,
            approve: jest.fn(),
            refuse: jest.fn(),
            record: jest.fn(),
            now: () => new Date('2026-10-23T15:00:00.000Z'),
          },
        ),
      ).rejects.toMatchObject({ code: 'freeze_access_denied' });
    }
    expect(loadFreeze).not.toHaveBeenCalled();
  });

  it('tells the Client when the Administrator refuses', async () => {
    const record = jest.fn().mockResolvedValue(undefined);

    await expect(
      decideFreeze(
        { freezeId: freeze.id, decision: 'refused' },
        {
          principal: staff('administrator'),
          loadFreeze: jest.fn().mockResolvedValue(freeze),
          approve: jest.fn(),
          refuse: jest.fn().mockResolvedValue(undefined),
          record,
          now: () => new Date('2026-10-23T15:00:00.000Z'),
        },
      ),
    ).resolves.toEqual({ state: 'refused' });

    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'freeze_refused',
        title: 'Pausa rechazada',
        message: 'Tu solicitud de pausa fue rechazada.',
      }),
    );
  });

  it('names both months when the Freeze crosses one', async () => {
    const record = jest.fn().mockResolvedValue(undefined);
    await decideFreeze(
      { freezeId: freeze.id, decision: 'approved' },
      {
        principal: staff('administrator'),
        loadFreeze: jest.fn().mockResolvedValue({
          ...freeze,
          startsOn: new Date('2026-11-30T00:00:00.000Z'),
          endsOn: new Date('2026-12-04T00:00:00.000Z'),
        }),
        approve: approved('2027-02-04'),
        refuse: jest.fn(),
        record,
        now: () => new Date('2026-10-23T15:00:00.000Z'),
      },
    );
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Del 30 nov al 4 dic: tu plan ahora vence el 4 feb.',
      }),
    );
  });

  it('names a one-day Freeze by its day', async () => {
    const record = jest.fn().mockResolvedValue(undefined);
    await decideFreeze(
      { freezeId: freeze.id, decision: 'approved' },
      {
        principal: staff('administrator'),
        loadFreeze: jest.fn().mockResolvedValue({
          ...freeze,
          startsOn: new Date('2026-11-16T00:00:00.000Z'),
          endsOn: new Date('2026-11-16T00:00:00.000Z'),
        }),
        approve: approved('2027-01-31'),
        refuse: jest.fn(),
        record,
        now: () => new Date('2026-10-23T15:00:00.000Z'),
      },
    );
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'El 16 nov: tu plan ahora vence el 31 ene.',
      }),
    );
  });

  it.each([
    [1, 'Se canceló 1 reserva y la clase volvió a tu plan.'],
    [2, 'Se cancelaron 2 reservas y las clases volvieron a tu plan.'],
  ])('says the %i Bookings it cancelled', async (cancelled, sentence) => {
    const record = jest.fn().mockResolvedValue(undefined);
    await decideFreeze(
      { freezeId: freeze.id, decision: 'approved' },
      {
        principal: staff('administrator'),
        loadFreeze: jest.fn().mockResolvedValue(freeze),
        approve: approved('2027-02-09', cancelled),
        refuse: jest.fn(),
        record,
        now: () => new Date('2026-10-23T15:00:00.000Z'),
      },
    );
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        message: `Tu plan ahora vence el 9 feb. ${sentence}`,
      }),
    );
  });
});

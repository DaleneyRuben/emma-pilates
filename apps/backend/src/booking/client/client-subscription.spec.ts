import { BookingAccessDeniedError } from '../commands/create-booking';
import { loadClientSubscription } from './client-subscription';

const today = new Date('2026-09-21T00:00:00.000Z');
const day = 24 * 60 * 60 * 1_000;
const principal = {
  accountId: 'account-id',
  authenticationSessionId: 'authentication-session-id',
  identity: { kind: 'client' as const, clientId: 'client-id' },
};
const subscription = (endsInDays: number) => ({
  id: 'subscription-id',
  planName: 'Paquete de 8 clases',
  originalClassAllowance: 8,
  remainingClassAllowance: 5,
  startsOn: new Date(today.getTime() - 10 * day),
  endsOn: new Date(today.getTime() + endsInDays * day),
});

describe('loadClientSubscription', () => {
  it('reports an active Subscription outside the renewal reminder window', async () => {
    const active = subscription(4);

    await expect(
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(active),
        findLatestSubscription: jest.fn(),
        findFutureSubscription: jest.fn().mockResolvedValue(null),
      }),
    ).resolves.toEqual({
      status: 'active',
      subscription: active,
      nextSubscription: null,
      founderRenewalDeadline: null,
      freeze: null,
      canRequestFreeze: false,
    });
  });

  it('reports expiring soon from three days before the paid-through date', async () => {
    const expiring = subscription(3);
    const findActiveSubscription = jest.fn().mockResolvedValue(expiring);

    await expect(
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription,
        findLatestSubscription: jest.fn(),
        findFutureSubscription: jest.fn().mockResolvedValue(null),
      }),
    ).resolves.toEqual({
      status: 'expiring_soon',
      subscription: expiring,
      nextSubscription: null,
      founderRenewalDeadline: null,
      freeze: null,
      canRequestFreeze: false,
    });
    expect(findActiveSubscription).toHaveBeenCalledWith('client-id', today);
  });

  it('reports the latest Subscription as expired when none is active', async () => {
    const expired = subscription(-10);
    const findLatestSubscription = jest.fn().mockResolvedValue(expired);

    await expect(
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(null),
        findLatestSubscription,
        findFutureSubscription: jest.fn(),
      }),
    ).resolves.toEqual({
      status: 'expired',
      subscription: expired,
      nextSubscription: null,
      founderRenewalDeadline: null,
      freeze: null,
      canRequestFreeze: false,
    });
    expect(findLatestSubscription).toHaveBeenCalledWith('client-id');
  });

  it('reports none when the Client never had a Subscription', async () => {
    await expect(
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(null),
        findLatestSubscription: jest.fn().mockResolvedValue(null),
        findFutureSubscription: jest.fn(),
      }),
    ).resolves.toEqual({
      status: 'none',
      subscription: null,
      nextSubscription: null,
      founderRenewalDeadline: null,
      freeze: null,
      canRequestFreeze: false,
    });
  });

  it('names the future Subscription when one is already queued', async () => {
    const active = subscription(10);
    const next = subscription(40);

    await expect(
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(active),
        findLatestSubscription: jest.fn(),
        findFutureSubscription: jest.fn().mockResolvedValue(next),
      }),
    ).resolves.toEqual({
      status: 'active',
      subscription: active,
      nextSubscription: next,
      founderRenewalDeadline: null,
      freeze: null,
      canRequestFreeze: false,
    });
  });

  it('names the founder renewal deadline from the current Subscription real end', async () => {
    const active = subscription(4);

    await expect(
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(active),
        findLatestSubscription: jest.fn(),
        findFutureSubscription: jest.fn().mockResolvedValue(null),
        readFounderRenewal: jest.fn().mockResolvedValue({ founderGapDays: 7 }),
      }),
    ).resolves.toEqual({
      status: 'active',
      subscription: active,
      nextSubscription: null,
      founderRenewalDeadline: '2026-10-03',
      freeze: null,
      canRequestFreeze: false,
    });
  });

  it('says when a Plan bought now starts, while the current one still has classes', async () => {
    const active = subscription(10);
    const readRenewalStartsOn = jest.fn().mockResolvedValue('2026-10-02');

    await expect(
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(active),
        findLatestSubscription: jest.fn(),
        findFutureSubscription: jest.fn().mockResolvedValue(null),
        readRenewalStartsOn,
      }),
    ).resolves.toMatchObject({ renewalStartsOn: '2026-10-02' });
    expect(readRenewalStartsOn).toHaveBeenCalledWith('client-id');
  });

  // Walkthrough finding 51 (booking ADR-0010): a refused Freeze does not
  // count, so the Client may ask again; the picker also needs the queued
  // next plan's start, which caps the frozen days.
  it('offers another Freeze after a refusal and names the queued plan start', async () => {
    const active = subscription(60);
    const refused = {
      id: 'freeze-id',
      state: 'refused' as const,
      startsOn: '2026-10-01',
      endsOn: '2026-10-05',
    };

    await expect(
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(active),
        findLatestSubscription: jest.fn(),
        findFutureSubscription: jest.fn().mockResolvedValue(null),
        readFreeze: jest.fn().mockResolvedValue(refused),
        readPlanDurationDays: jest.fn().mockResolvedValue(90),
        readQueuedPlanStart: jest.fn().mockResolvedValue({
          startsOn: '2026-11-30',
          followsFreeze: true,
        }),
      }),
    ).resolves.toMatchObject({
      freeze: refused,
      canRequestFreeze: true,
      queuedPlanStartsOn: '2026-11-30',
      freezeMovesNextPlan: true,
    });
  });

  it.each([
    ['2026-12-05', { nextPlanStartsOn: '2026-11-30' }],
    ['2026-12-09', {}],
  ])(
    'says where the next plan was only while it starts on the moved day (%s)',
    async (queued, expected) => {
      const approved = {
        id: 'freeze-id',
        state: 'approved' as const,
        startsOn: '2026-10-01',
        endsOn: '2026-10-05',
      };
      const view = await loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(subscription(60)),
        findLatestSubscription: jest.fn(),
        findFutureSubscription: jest.fn().mockResolvedValue(null),
        readFreeze: jest.fn().mockResolvedValue({
          ...approved,
          nextPlanStartsOn: '2026-11-30',
          nextPlanStartsOnAfter: '2026-12-05',
        }),
        readQueuedPlanStart: jest.fn().mockResolvedValue({
          startsOn: queued,
          followsFreeze: true,
        }),
      });
      expect(view.freeze).toEqual({
        ...approved,
        ...expected,
        ...('nextPlanStartsOn' in expected
          ? { nextPlanStartsOnAfter: queued }
          : {}),
      });
    },
  );

  it('says where the next plan would start once a request is approved', async () => {
    const view = await loadClientSubscription({
      principal,
      today,
      findActiveSubscription: jest.fn().mockResolvedValue(subscription(60)),
      findLatestSubscription: jest.fn(),
      findFutureSubscription: jest.fn().mockResolvedValue(null),
      readFreeze: jest.fn().mockResolvedValue({
        id: 'freeze-id',
        state: 'requested',
        startsOn: '2026-10-01',
        endsOn: '2026-10-05',
      }),
      readQueuedPlanStart: jest.fn().mockResolvedValue({
        startsOn: '2026-11-30',
        followsFreeze: true,
      }),
    });
    expect(view.freeze).toMatchObject({
      nextPlanStartsOn: '2026-11-30',
      nextPlanStartsOnAfter: '2026-12-05',
    });
  });

  it('promises no new start for a courtesy, which no Freeze moves', async () => {
    const view = await loadClientSubscription({
      principal,
      today,
      findActiveSubscription: jest.fn().mockResolvedValue(subscription(60)),
      findLatestSubscription: jest.fn(),
      findFutureSubscription: jest.fn().mockResolvedValue(null),
      readFreeze: jest.fn().mockResolvedValue({
        id: 'freeze-id',
        state: 'requested',
        startsOn: '2026-10-01',
        endsOn: '2026-10-05',
      }),
      readQueuedPlanStart: jest.fn().mockResolvedValue({
        startsOn: '2026-11-30',
        followsFreeze: false,
      }),
    });
    expect(view.queuedPlanStartsOn).toBe('2026-11-30');
    expect(view).not.toHaveProperty('freezeMovesNextPlan');
    expect(view.freeze).not.toHaveProperty('nextPlanStartsOn');
  });

  it('offers another Freeze after she withdrew one', async () => {
    await expect(
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(subscription(60)),
        findLatestSubscription: jest.fn(),
        findFutureSubscription: jest.fn().mockResolvedValue(null),
        readFreeze: jest.fn().mockResolvedValue({
          id: 'freeze-id',
          state: 'withdrawn',
          startsOn: '2026-10-01',
          endsOn: '2026-10-05',
        }),
        readPlanDurationDays: jest.fn().mockResolvedValue(90),
      }),
    ).resolves.toMatchObject({ canRequestFreeze: true });
  });

  it('offers no Freeze while one is requested or approved', async () => {
    for (const state of ['requested', 'approved'] as const) {
      await expect(
        loadClientSubscription({
          principal,
          today,
          findActiveSubscription: jest.fn().mockResolvedValue(subscription(60)),
          findLatestSubscription: jest.fn(),
          findFutureSubscription: jest.fn().mockResolvedValue(null),
          readFreeze: jest.fn().mockResolvedValue({
            id: 'freeze-id',
            state,
            startsOn: '2026-10-01',
            endsOn: '2026-10-05',
          }),
          readPlanDurationDays: jest.fn().mockResolvedValue(90),
        }),
      ).resolves.toMatchObject({ canRequestFreeze: false });
    }
  });

  // Presale: she pays in January for a Plan that starts on opening day. Builds
  // up to 1.7.0 know no «yet to start» state: `active` with the same Plan as
  // the next one draws her Plan, its start day, and no second purchase.
  describe('with a paid Plan that has not started', () => {
    const toStart = {
      ...subscription(37),
      id: 'to-start-id',
      startsOn: new Date(today.getTime() + 7 * day),
    };
    const load = (
      overrides: Partial<Parameters<typeof loadClientSubscription>[0]>,
    ) =>
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(null),
        findLatestSubscription: jest.fn().mockResolvedValue(toStart),
        findFutureSubscription: jest.fn().mockResolvedValue(toStart),
        ...overrides,
      });

    it('reports it as yet to start, never as expired', async () => {
      await expect(load({})).resolves.toEqual({
        status: 'active',
        startsLater: true,
        subscription: toStart,
        nextSubscription: toStart,
        founderRenewalDeadline: null,
        freeze: null,
        canRequestFreeze: false,
      });
    });

    it('reports it between a Plan that ended and the next one', async () => {
      await expect(
        load({
          findLatestSubscription: jest.fn().mockResolvedValue(subscription(-3)),
        }),
      ).resolves.toMatchObject({ startsLater: true, subscription: toStart });
    });

    it('names the Plan that ended before it', async () => {
      const previousPlan = { planName: '4 clases', endsOn: '2026-09-18' };
      const readPreviousPlan = jest.fn().mockResolvedValue(previousPlan);

      await expect(load({ readPreviousPlan })).resolves.toMatchObject({
        startsLater: true,
        previousPlan,
      });
      expect(readPreviousPlan).toHaveBeenCalledWith('client-id', today);
    });

    it('says when an Observation holds it', async () => {
      const pause = {
        paymentId: 'payment-id',
        reason: 'El monto no coincide',
        observedAt: '2026-09-20T15:00:00.000Z',
        amountDueCentavos: 59_000,
        regularization: 'awaiting_receipt' as const,
      };
      const readPause = jest.fn().mockResolvedValue(pause);

      await expect(load({ readPause })).resolves.toMatchObject({ pause });
      expect(readPause).toHaveBeenCalledWith('to-start-id');
    });

    it('names the Plan after a Guest Pass that has not started, not the pass', async () => {
      const pass = {
        ...toStart,
        id: 'pass-id',
        guestPass: { usedClassStartsAt: null },
      };
      const findFutureSubscription = jest
        .fn()
        .mockResolvedValueOnce(pass)
        .mockResolvedValueOnce(null);

      await expect(load({ findFutureSubscription })).resolves.toMatchObject({
        startsLater: true,
        subscription: pass,
        nextSubscription: null,
      });
      expect(findFutureSubscription).toHaveBeenLastCalledWith(
        'client-id',
        pass.startsOn,
      );
    });
  });

  it('denies Staff principals', async () => {
    await expect(
      loadClientSubscription({
        principal: {
          ...principal,
          identity: {
            kind: 'staff',
            staffMemberId: 'staff-id',
            role: 'assistant',
            branchIds: [],
          },
        },
        today,
        findActiveSubscription: jest.fn(),
        findLatestSubscription: jest.fn(),
        findFutureSubscription: jest.fn(),
      }),
    ).rejects.toBeInstanceOf(BookingAccessDeniedError);
  });
});

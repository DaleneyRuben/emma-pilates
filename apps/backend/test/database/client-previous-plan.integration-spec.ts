import { randomUUID } from 'node:crypto';
import { clientSubscriptionPauseReads } from '../../src/booking/client/client-subscription-pause-reads';
import {
  fixtures,
  now,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const civil = (day: string) => new Date(`${day}T00:00:00.000Z`);
const today = civil('2026-09-21');
const centro = fixtures.branches.find((branch) => branch.name === 'Centro')!;

// Owner, 2026-12-23: with a Plan yet to start, Mi plan also says which one ended.
describe('the Plan that ended before the one yet to start', () => {
  let world: PaymentWorld;

  beforeAll(async () => {
    world = await startPaymentWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const read = (clientId: string) =>
    clientSubscriptionPauseReads(world.prisma).readPreviousPlan(
      clientId,
      today,
    );
  const bought = async (name: string) => {
    const client = await world.newClient(name);
    await world.commands().recordCashPayment(
      {
        clientId: client.clientId,
        planId: plan.id,
        branchId: centro.id,
        startsOn: '2026-10-05',
      },
      await world.staffPrincipal('camila.rojas@example.com'),
      randomUUID(),
    );
    return client;
  };
  const ended = (clientId: string, endsOn: string, endedByVoid = false) =>
    world.prisma.subscription.create({
      data: {
        clientId,
        planId: plan.id,
        planNameSnapshot: 'Paquete de 4 clases',
        durationDaysSnapshot: 30,
        originalClassAllowance: 4,
        remainingClassAllowance: 1,
        startsOn: civil('2026-08-20'),
        endsOn: civil(endsOn),
        endedByVoid,
        state: 'EXPIRED',
        activatedAt: now,
        expiredAt: now,
      },
    });

  it('is none in a first purchase', async () => {
    const client = await bought('Primera compra');

    await expect(read(client.clientId)).resolves.toBeNull();
  });

  it('is the last one that ended, never a voided sale', async () => {
    const client = await bought('Vuelve después de unos días');
    await ended(client.clientId, '2026-09-18');
    await ended(client.clientId, '2026-09-19', true);

    await expect(read(client.clientId)).resolves.toEqual({
      planName: 'Paquete de 4 clases',
      endsOn: '2026-09-18',
    });
  });
});

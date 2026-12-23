import { randomUUID } from 'node:crypto';
import { createAssistantClientOperations } from '../../src/booking/assistant/assistant-operations';
import { createAllowanceAdjustmentCommand } from '../../src/booking/payments/allowance-adjustment-provider';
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
describe('a Plan yet to start: the one before it, and the desk search', () => {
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

  it('takes the class an Administrator returns before its first day', async () => {
    const { clientId } = await bought('Devolución por empezar');
    const plan = await world.prisma.subscription.findFirstOrThrow({
      where: { clientId },
      select: { id: true },
    });

    await createAllowanceAdjustmentCommand(world.prisma, () => now)(
      { clientId, classes: 1, reason: 'class_return' },
      await world.staffPrincipal('paola.mendoza@example.com'),
    );

    await expect(
      world.prisma.allowanceAdjustment.findMany({
        where: { clientId, reason: 'CLASS_RETURN' },
        select: { subscriptionId: true, classes: true },
      }),
    ).resolves.toEqual([{ subscriptionId: plan.id, classes: 1 }]);
  });

  it('gives its day in the desk search, and none while another is in force', async () => {
    await bought('Buscada por empezar');
    const running = await bought('Buscada con plan');
    await ended(running.clientId, '2026-09-30').then(({ id }) =>
      world.prisma.subscription.update({
        where: { id },
        data: { state: 'ACTIVE', expiredAt: null },
      }),
    );
    await world.newClient('Buscada sin plan');

    const found = await createAssistantClientOperations({
      prisma: world.prisma,
      payments: world.commands(),
      now: () => now,
    }).search(
      { query: 'Buscada' },
      await world.staffPrincipal('camila.rojas@example.com'),
    );

    expect(
      Object.fromEntries(
        found.map(({ name, planStartsOn }) => [name, planStartsOn]),
      ),
    ).toEqual({
      'Buscada con plan': null,
      'Buscada por empezar': '2026-10-05',
      'Buscada sin plan': null,
    });
  });
});

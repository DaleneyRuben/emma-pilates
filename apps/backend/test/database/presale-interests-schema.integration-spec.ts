import { randomUUID } from 'node:crypto';
import {
  now,
  PaymentWorld,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

// Follow-up 338b (migration approved by the owner on 2026-12-17): one
// «Avísame» request per Client, told once, never before she asked.
describe('presale interests schema (PostgreSQL)', () => {
  let world: PaymentWorld;

  beforeAll(async () => {
    world = await startPaymentWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const insert = (
    clientId: string,
    requestedAt: Date,
    notifiedAt: Date | null = null,
  ) =>
    world.prisma.$executeRaw`
      INSERT INTO booking.presale_interests (id, client_id, requested_at, notified_at)
      VALUES (${randomUUID()}::uuid, ${clientId}::uuid, ${requestedAt}, ${notifiedAt})`;

  it('keeps one request per Client', async () => {
    const { clientId } = await world.newClient('Avísame Una');
    await insert(clientId, now);

    await expect(insert(clientId, now)).rejects.toThrow();
  });

  it('never tells her before she asked', async () => {
    const { clientId } = await world.newClient('Avísame Antes');
    const before = new Date(now.getTime() - 60_000);

    await expect(insert(clientId, now, before)).rejects.toThrow();
    await expect(insert(clientId, now, now)).resolves.toBe(1);
  });

  it('belongs to an existing Client', async () => {
    await expect(insert(randomUUID(), now)).rejects.toThrow();
  });
});

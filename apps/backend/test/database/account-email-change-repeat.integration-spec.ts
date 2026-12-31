import { randomUUID } from 'node:crypto';
import {
  later,
  now,
  startEmailChangeWorld,
  type EmailChangeWorld,
} from './account-email-change-test-support';

// IDN-008 E7 (ADR-0029): asked again while the recipient lane is closed,
// nothing is sent, so the link she already has keeps working.
describe('an email change asked again for the same address', () => {
  let world: EmailChangeWorld;

  beforeAll(async () => {
    world = await startEmailChangeWorld();
  });
  afterAll(() => world?.stop());

  const complete = (digest: Uint8Array, minutes: number) =>
    world.gateway.complete({ tokenDigest: digest, now: later(minutes) });

  it('keeps the pending change and its link 30 seconds later', async () => {
    const { accountId } = await world.activeAccount();
    const newEmail = `${randomUUID()}@example.com`;
    const first = world.request(accountId, newEmail);
    await first.outcome;

    const again = world.request(accountId, newEmail, later(0.5));
    await expect(again.outcome).resolves.toBe('requested');

    await expect(world.jobsFor(again.issued.token.id)).resolves.toEqual([]);
    await expect(world.throttleEvents(newEmail)).resolves.toBe(1);
    await expect(
      world.gateway.readPending({ accountId, now: later(1) }),
    ).resolves.toEqual({
      email: newEmail,
      requestedAt: now,
      expiresAt: later(24 * 60),
    });
    await expect(complete(first.issued.digest, 5)).resolves.toBe('changed');
  });

  it('sends a new link 61 seconds later, and only that one works', async () => {
    const { accountId } = await world.activeAccount();
    const newEmail = `${randomUUID()}@example.com`;
    const first = world.request(accountId, newEmail);
    await first.outcome;
    const again = world.request(accountId, newEmail, later(61 / 60));
    await again.outcome;

    await expect(complete(first.issued.digest, 5)).resolves.toBe('expired');
    await expect(complete(again.issued.digest, 5)).resolves.toBe('changed');
  });

  // E8: what she reads never says that somebody else uses the address.
  it.each([0.5, 61 / 60])(
    'shows the same pending change for a used address, %d minutes later',
    async (minutes) => {
      const read = async (newEmail: string) => {
        const { accountId } = await world.activeAccount();
        await world.request(accountId, newEmail).outcome;
        await world.request(accountId, newEmail, later(minutes)).outcome;
        const pending = await world.gateway.readPending({
          accountId,
          now: later(2),
        });
        return pending?.requestedAt;
      };
      const free = await read(`${randomUUID()}@example.com`);
      const used = await read((await world.activeAccount()).email);

      expect(used).toEqual(free);
    },
  );
});

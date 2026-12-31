import { randomUUID } from 'node:crypto';
import {
  createNotificationStore,
  recordNotification,
} from '../../src/notifications/prisma-notification-store';
import { createPrismaPushDeliveries } from '../../src/notifications/push/prisma-push-deliveries';
import { notificationCutoff } from '../../src/notifications/remove-notification';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const day = 86_400_000;

describe('the number on the app icon', () => {
  let world: EvaluationTestWorld;
  const now = () => fixtureNow;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  it('a push counts what the inbox counts', async () => {
    const { accountId } = await world.principalOf('lucia@example.com');
    await world.prisma.notification.updateMany({
      where: { accountId },
      data: { readAt: fixtureNow },
    });
    const notify = (occurredAt: Date) =>
      recordNotification(world.prisma, {
        accountId,
        category: 'booking_schedule',
        type: 'waitlist_promoted',
        businessEventKey: `waitlist-promoted:${randomUUID()}`,
        title: 'Cupo liberado',
        message: '¡Tienes un cupo!',
        destination: { type: 'booking', id: randomUUID() },
        occurredAt,
      });
    const counts = async () => ({
      push: await createPrismaPushDeliveries(world.prisma, now).countUnread(
        accountId,
      ),
      inbox: await createNotificationStore(world.prisma).countUnread(
        accountId,
        notificationCutoff(fixtureNow),
      ),
    });
    await notify(fixtureNow);
    // Control: with nothing old, both agree.
    await expect(counts()).resolves.toEqual({ push: 1, inbox: 1 });
    for (let index = 0; index < 4; index += 1)
      await notify(new Date(fixtureNow.getTime() - 40 * day));
    await expect(counts()).resolves.toEqual({ push: 1, inbox: 1 });
  });
});

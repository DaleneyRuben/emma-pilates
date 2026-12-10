import { randomUUID } from 'node:crypto';
import { AdministrationError } from '../../src/booking/administration/administration-errors';
import { createPrismaClientContacts } from '../../src/booking/first-90-days/client-contacts';
import { createPrismaContactAlerts } from '../../src/booking/first-90-days/prisma-contact-alerts';
import {
  realPlanWhere,
  sweepPlanContactAlerts,
} from '../../src/booking/first-90-days/prisma-plan-contact-alerts';
import { boliviaInstant } from '../../src/time/bolivia-time';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const day = 24 * 60 * 60 * 1_000;
const codeOf = (work: Promise<unknown>): Promise<string> =>
  work.then(
    () => 'resolved',
    (error: unknown) =>
      error instanceof AdministrationError ? error.code : String(error),
  );

// Staff usability 4.1/4.2: plan reasons in «Para contactar», and contacts
// logged by hand.
describe('plan contact alerts and logged contacts', () => {
  let world: EvaluationTestWorld;
  let clientId: string;
  let endsOn: Date;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    const latest = await world.prisma.subscription.groupBy({
      by: ['clientId'],
      where: realPlanWhere,
      _max: { endsOn: true },
      orderBy: { clientId: 'asc' },
    });
    clientId = latest[0].clientId;
    endsOn = latest[0]._max.endsOn!;
  });

  afterAll(async () => {
    await world?.stop();
  });

  const openReasons = () =>
    world.prisma.contactAlert.findMany({
      where: { clientId, contactedAt: null, deletedAt: null },
      select: { id: true, reason: true },
    });

  it('opens «vence pronto» once, then «vencido», and logs a contact for them', async () => {
    const threeDaysBefore = boliviaInstant(
      new Date(endsOn.getTime() - 3 * day),
      12 * 60,
    );
    await sweepPlanContactAlerts(world.prisma, threeDaysBefore);
    await sweepPlanContactAlerts(world.prisma, threeDaysBefore);
    expect((await openReasons()).map((row) => row.reason)).toContain(
      'PLAN_ENDS_WITHIN_5_DAYS',
    );

    const listed = await createPrismaContactAlerts(world.prisma).findOpen(
      clientId,
    );
    expect(listed[0]?.planEndsOn).toEqual(endsOn);

    const afterEnd = boliviaInstant(
      new Date(endsOn.getTime() + 2 * day),
      12 * 60,
    );
    await sweepPlanContactAlerts(world.prisma, afterEnd);
    const reasons = (await openReasons()).map((row) => row.reason);
    expect(reasons).toContain('PLAN_EXPIRED_NOT_RENEWED');
    expect(reasons).not.toContain('PLAN_ENDS_WITHIN_5_DAYS');

    const admin = await world.principalOf('paola.mendoza@example.com');
    const contacts = createPrismaClientContacts(world.prisma, () => afterEnd);
    await expect(
      codeOf(
        contacts.log(
          clientId,
          { outcome: 'will_renew' },
          await world.principalOf('camila.rojas@example.com'),
        ),
      ),
    ).resolves.toBe('administration_access_denied');
    await expect(
      codeOf(
        contacts.log(
          clientId,
          { outcome: 'will_renew', contactAlertId: randomUUID() },
          admin,
        ),
      ),
    ).resolves.toBe('contact_alert_not_found');

    const logged = await contacts.log(
      clientId,
      { outcome: 'will_renew', note: ' Renueva el lunes ' },
      admin,
    );
    expect(await openReasons()).toEqual([]);
    await expect(contacts.list(clientId, admin)).resolves.toEqual([
      expect.objectContaining({
        contactId: logged.contactId,
        outcome: 'will_renew',
        note: 'Renueva el lunes',
        contactedByName: expect.any(String) as string,
      }),
    ]);

    await contacts.undo(clientId, logged.contactId, admin);
    await contacts.undo(clientId, logged.contactId, admin);
    expect((await openReasons()).map((row) => row.reason)).toEqual([
      'PLAN_EXPIRED_NOT_RENEWED',
    ]);
    await expect(contacts.list(clientId, admin)).resolves.toEqual([]);
  });
});

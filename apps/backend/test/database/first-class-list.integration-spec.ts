import { createPrismaClientContacts } from '../../src/booking/first-90-days/client-contacts';
import { listContactAlerts } from '../../src/booking/first-90-days/list-contact-alerts';
import { createPrismaContactAlerts } from '../../src/booking/first-90-days/prisma-contact-alerts';
import { sweepPlanContactAlerts } from '../../src/booking/first-90-days/prisma-plan-contact-alerts';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  day,
  hour,
  startFirstClassWorld,
  type FirstClassWorld,
} from './first-class-test-support';
import { denied } from './unfinished-purchases-test-support';

// «Primera clase»: who missed the first class, or came and bought no Plan.
describe('First class list (PostgreSQL)', () => {
  let studio: FirstClassWorld;
  const names = async (at: Date) => {
    const list = await studio.firstClass(at).list(studio.administrator);
    return {
      missed: list.missed.map((item) => item.name),
      came: list.came.map((item) => item.name),
    };
  };

  const follow = async (at: Date) => {
    const { items } = await listContactAlerts(studio.administrator, {
      now: () => at,
      today: boliviaDate,
      findOpen: createPrismaContactAlerts(studio.prisma, () => at).findOpen,
      onAnotherList: () =>
        studio.lists(at).beforeFollowUp(studio.administrator),
    });
    return items.map((item) => item.name);
  };
  const alert = (clientId: string) =>
    studio.prisma.contactAlert.create({
      data: {
        clientId,
        reason: 'FEWER_THAN_2_CLASSES_BY_DAY_15',
        openedAt: studio.later(2 * day),
      },
    });

  beforeAll(async () => {
    studio = await startFirstClassWorld();
  });
  // Each spec starts past the 30 days of the one before.
  beforeEach(async () => {
    for (let times = 0; times < 5; times += 1) await studio.nextSpec();
  });
  afterAll(async () => {
    await studio?.stop();
  });

  it('lists a guest who missed it and a single class that came', async () => {
    const guest = await studio.guestOf('Mariana Quiroga', 'Abril Salinas');
    const single = await studio.withSingleClass('Noelia Franco');
    await studio.book(guest, studio.later(day), 'NO_SHOW');
    await studio.book(single, studio.later(2 * day), 'ATTENDED');

    const list = await studio
      .firstClass(studio.later(3 * day))
      .list(studio.coordinator);

    expect(list.missed).toEqual([
      {
        clientId: guest.clientId,
        name: 'Abril Salinas',
        photo: null,
        phone: null,
        attended: false,
        origin: 'guest',
        hostName: 'Mariana Quiroga',
        startsAt: studio.later(day),
        classTypeName: 'Reformer suave',
        trainerName: 'Daniela Ortiz',
      },
    ]);
    expect(list.came).toEqual([
      expect.objectContaining({
        clientId: single.clientId,
        origin: 'single_class',
        hostName: null,
      }),
    ]);
  });

  it('waits until attendance is marked', async () => {
    const single = await studio.withSingleClass('Sin asistencia');
    await studio.book(single, studio.later(day));

    await expect(names(studio.later(2 * day))).resolves.toEqual({
      missed: [],
      came: [],
    });
  });

  it('drops who buys a plan, and lists her again when the sale is voided', async () => {
    const single = await studio.withSingleClass('Camila Soto');
    await studio.book(single, studio.later(day), 'ATTENDED');
    const sale = await studio.sellForCash(
      single.clientId,
      studio.later(2 * day),
    );
    const at = studio.later(2 * day + hour);
    await expect(names(at)).resolves.toEqual({ missed: [], came: [] });

    await createPrismaVoidPayment(studio.prisma).voidPayment({
      paymentId: sale.id,
      reason: 'Se equivocó de plan',
      actor: {
        accountId: studio.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now: at,
    });

    await expect(names(at)).resolves.toEqual({
      missed: [],
      came: ['Camila Soto'],
    });
  });

  it('leaves an unfinished purchase to its own list', async () => {
    const single = await studio.withSingleClass('Brenda Aliaga');
    await studio.book(single, studio.later(day), 'ATTENDED');
    await studio.beginFor(single, studio.later(2 * day));

    const at = studio.later(2 * day + hour);
    await expect(studio.namesAt(at)).resolves.toEqual(['Brenda Aliaga']);
    await expect(names(at)).resolves.toEqual({ missed: [], came: [] });
  });

  it('does not write again after the team wrote about the purchase', async () => {
    const single = await studio.withSingleClass('Ya le escribieron');
    await studio.book(single, studio.later(day), 'ATTENDED');
    const purchaseIntentId = await studio.beginFor(
      single,
      studio.later(2 * day),
    );
    const at = studio.later(3 * day + hour);
    await studio
      .purchases(at)
      .markContacted(purchaseIntentId, studio.administrator);

    await expect(names(at)).resolves.toEqual({ missed: [], came: [] });
  });

  it('keeps who another list shows out of the follow-up', async () => {
    const came = await studio.withSingleClass('Solo primera clase');
    await studio.book(came, studio.later(day), 'ATTENDED');
    const buying = await studio.withSingleClass('Solo compras');
    await studio.beginFor(buying, studio.later(2 * day));
    const quiet = await studio.withSingleClass('Solo seguimiento');
    await Promise.all(
      [came, buying, quiet].map(({ clientId }) => alert(clientId)),
    );

    await expect(follow(studio.later(2 * day + hour))).resolves.toEqual([
      'Solo seguimiento',
    ]);
  });

  // Owner, 2026-12-23: seven days (booking ADR-0020).
  it('keeps who was contacted about a purchase out of the follow-up for 7 days', async () => {
    const contacted = await studio.withSingleClass('Compra contactada');
    const closed = await studio.withSingleClass('Compra cerrada');
    // The alerts of the other specs are still open.
    const bothOf = async (at: Date) =>
      (await follow(at)).filter((name) => name.startsWith('Compra ')).sort();
    const contactedPurchase = await studio.beginFor(
      contacted,
      studio.later(2 * day),
    );
    const closedPurchase = await studio.beginFor(closed, studio.later(2 * day));
    await alert(contacted.clientId);
    await alert(closed.clientId);
    const at = studio.later(2 * day + hour);
    await expect(bothOf(at)).resolves.toEqual([]);

    const purchases = studio.purchases(at);
    await purchases.markContacted(contactedPurchase, studio.coordinator);
    await purchases.close(closedPurchase, studio.coordinator);
    await expect(bothOf(at)).resolves.toEqual(['Compra cerrada']);

    const back = new Date(at.getTime() + 7 * day);
    await expect(bothOf(new Date(back.getTime() - 1))).resolves.toEqual([
      'Compra cerrada',
    ]);
    await expect(bothOf(back)).resolves.toEqual([
      'Compra cerrada',
      'Compra contactada',
    ]);
  });

  it('leaves when a contact is logged, and comes back when it is undone', async () => {
    const guest = await studio.guestOf('Isabel Arce', 'Con contacto');
    await studio.book(guest, studio.later(day), 'NO_SHOW');
    const at = studio.later(2 * day);
    const contacts = createPrismaClientContacts(studio.prisma, () => at);

    const { contactId } = await contacts.log(
      guest.clientId,
      { outcome: 'no_answer' },
      studio.coordinator,
    );
    await expect(names(at)).resolves.toEqual({ missed: [], came: [] });

    await contacts.undo(guest.clientId, contactId, studio.coordinator);
    await expect(names(at)).resolves.toEqual({
      missed: ['Con contacto'],
      came: [],
    });
  });

  it('still asks to write later, for another reason, to who was contacted', async () => {
    const single = await studio.withSingleClass('Compra después');
    await studio.book(single, studio.later(day), 'ATTENDED');
    const wroteAt = studio.later(2 * day);
    await createPrismaClientContacts(studio.prisma, () => wroteAt).log(
      single.clientId,
      { outcome: 'responded' },
      studio.coordinator,
    );
    await studio.sellForCash(single.clientId, studio.later(3 * day));
    const { _max } = await studio.prisma.subscription.aggregate({
      where: { clientId: single.clientId },
      _max: { endsOn: true },
    });

    await sweepPlanContactAlerts(
      studio.prisma,
      new Date(_max.endsOn!.getTime() - 2 * day),
    );

    await expect(
      studio.prisma.contactAlert.findMany({
        where: { clientId: single.clientId, contactedAt: null },
        select: { reason: true },
      }),
    ).resolves.toEqual([{ reason: 'PLAN_ENDS_WITHIN_5_DAYS' }]);
  });

  it('stops counting a single class once its sale is voided', async () => {
    const single = await studio.withSingleClass('Venta anulada');
    await studio.book(single, studio.later(day), 'ATTENDED');
    const at = studio.later(2 * day);
    await expect(names(at)).resolves.toMatchObject({
      came: ['Venta anulada'],
    });
    const sale = await studio.prisma.payment.findFirstOrThrow({
      where: { clientId: single.clientId },
      select: { id: true },
    });
    await createPrismaVoidPayment(studio.prisma).voidPayment({
      paymentId: sale.id,
      reason: 'Se cobró por error',
      actor: {
        accountId: studio.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now: at,
    });

    await expect(names(at)).resolves.toEqual({ missed: [], came: [] });
  });

  it('waits for the next class, also while it has no attendance yet', async () => {
    const single = await studio.withSingleClass('Con otra clase');
    await studio.book(single, studio.later(day), 'NO_SHOW');
    await studio.book(single, studio.later(3 * day));

    for (const at of [2 * day, 3 * day + hour]) {
      await expect(names(studio.later(at))).resolves.toEqual({
        missed: [],
        came: [],
      });
    }
  });

  it('is only for the Administrator and the Coordinator', async () => {
    await denied(studio.firstClass(studio.later(0)).list(studio.assistant));
  });
});

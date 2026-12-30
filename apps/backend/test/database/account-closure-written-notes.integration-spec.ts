import { createPrismaAccountClosure } from '../../src/booking/account-closure/prisma-account-closure';
import { createPrismaClientContacts } from '../../src/booking/first-90-days/client-contacts';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import {
  closureNow,
  closurePassword,
  startClosureWorld,
  type ClosureWorld,
} from './account-closure-test-support';

// ADR-0097: a closed Account loses what was written about her, and its rows
// stay for the studio's history.
describe('what was written about a Client who closes her Account', () => {
  let world: ClosureWorld;

  beforeAll(async () => {
    world = await startClosureWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const anHourBefore = new Date(closureNow.getTime() - 3_600_000);
  const close = (client: Awaited<ReturnType<ClosureWorld['newClient']>>) =>
    createPrismaAccountClosure(world.prisma, { now: () => closureNow }).close(
      { clientId: client.clientId, password: closurePassword },
      client.principal,
    );
  const contactsOf = (clientId: string) =>
    world.prisma.clientContact.findMany({
      where: { clientId },
      select: { note: true, outcome: true, deletedAt: true },
    });

  it("erases the note of each contact and keeps the contact, never another Client's", async () => {
    const laura = await world.newClient('Laura Justiniano');
    const other = await world.newClient('Otra Clienta');
    const contacts = createPrismaClientContacts(
      world.prisma,
      () => anHourBefore,
    );
    for (const { clientId } of [laura, other]) {
      await contacts.log(
        clientId,
        { outcome: 'responded', note: 'Está embarazada, vuelve en marzo' },
        world.administrator,
      );
    }

    await close(laura);

    await expect(contactsOf(laura.clientId)).resolves.toEqual([
      { note: null, outcome: 'responded', deletedAt: null },
    ]);
    await expect(contactsOf(other.clientId)).resolves.toEqual([
      expect.objectContaining({ note: 'Está embarazada, vuelve en marzo' }),
    ]);
  });

  it.each([
    ['nobody answered', null],
    ['approved', 'approved'],
    ['refused', 'refused'],
  ] as const)(
    'erases why she asked for a pause %s, and Pausas still lists it',
    async (_, decision) => {
      const mariana = await world.newClient('Mariana Justiniano');
      const pauses = createPrismaPaymentCommands(world.prisma, {
        now: () => closureNow,
      });
      const { id } = await pauses.requestFreeze(
        {
          subscriptionId: mariana.subscriptionId,
          startsOn: '2026-09-28',
          endsOn: '2026-10-05',
          reason: 'Me operan de la rodilla',
        },
        mariana.principal,
      );
      if (decision !== null) {
        await pauses.decideFreeze(
          {
            freezeId: id,
            decision,
            ...(decision === 'refused'
              ? { refusalReason: 'Por tu operación conviene otra pausa' }
              : {}),
          },
          world.administrator,
        );
      }

      await close(mariana);

      const listed = [
        ...(await pauses.listRequestedFreezes(world.administrator)),
        ...(await pauses.listDecidedFreezes(world.administrator)),
      ].filter((row) => row.id === id);
      expect(listed).toEqual([
        expect.objectContaining({
          clientName: 'Cliente eliminado',
          startsOn: '2026-09-28',
          endsOn: '2026-10-05',
          state: decision ?? 'requested',
          reason: '—',
        }),
      ]);
      await expect(
        world.prisma.freeze.findUniqueOrThrow({
          where: { id },
          select: { reason: true, refusalReason: true },
        }),
      ).resolves.toEqual({ reason: '—', refusalReason: null });
    },
  );
});

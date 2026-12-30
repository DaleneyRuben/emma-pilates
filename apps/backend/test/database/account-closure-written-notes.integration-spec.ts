import { createPrismaAccountClosure } from '../../src/booking/account-closure/prisma-account-closure';
import { createPrismaClientContacts } from '../../src/booking/first-90-days/client-contacts';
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
});

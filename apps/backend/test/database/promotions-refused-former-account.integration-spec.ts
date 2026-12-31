import { createPrismaAccountClosure } from '../../src/booking/account-closure/prisma-account-closure';
import { updateAdministratorClientProfile } from '../../src/booking/clients/administrator-clients';
import { createPrismaAdministratorClients } from '../../src/booking/clients/prisma-administrator-clients';
import { createPrismaPromotionContacts } from '../../src/booking/promotion-contacts/prisma-promotion-contacts';
import {
  closureNow,
  closurePassword,
  startClosureWorld,
  type ClosureWorld,
} from './account-closure-test-support';

describe('promotions refused by who came back', () => {
  let world: ClosureWorld;
  beforeAll(async () => {
    world = await startClosureWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  it('who came back and wants no promotions is not a contact by her old account', async () => {
    const first = await world.newClient('Camila Vuelve');
    await createPrismaAccountClosure(world.prisma, {
      now: () => closureNow,
    }).close(
      {
        clientId: first.clientId,
        password: closurePassword,
        keepPromotions: true,
      },
      first.principal,
    );
    // She registers again with the same address, which the closure freed.
    const back = await world.newClient('Camila Vuelve', {
      subscription: false,
    });
    await world.prisma.account.update({
      where: { id: back.accountId },
      data: { email: first.email },
    });
    const contacts = async () =>
      (await createPrismaPromotionContacts(world.prisma).listAll())
        .filter(({ email }) => email === first.email)
        .map(({ kind }) => kind)
        .sort();
    await expect(contacts()).resolves.toEqual(['client', 'former_client']);
    await updateAdministratorClientProfile(
      {
        clientId: back.clientId,
        name: 'Camila Vuelve',
        phone: '70000000',
        promotionsRefused: true,
      },
      world.administrator,
      {
        directory: createPrismaAdministratorClients(world.prisma),
        now: () => closureNow,
      },
    );
    // Control: the mark takes her live row out.
    await expect(contacts()).resolves.not.toContain('client');
    await expect(contacts()).resolves.toEqual([]);
  });
});

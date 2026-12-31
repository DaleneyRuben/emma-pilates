import { boliviaDate } from '../../src/time/bolivia-time';
import { createAssistantClientRepository } from '../../src/booking/assistant/prisma-assistant-client-repository';
import { createPrismaAdministratorClients } from '../../src/booking/clients/prisma-administrator-clients';
import { createPrismaPromotionContacts } from '../../src/booking/promotion-contacts/prisma-promotion-contacts';
import {
  closureNow,
  startClosureWorld,
  type ClosureWorld,
} from './account-closure-test-support';

// Owner, 2026-12-31 (V09-12): a phone is found however it is written.
describe('searching a client by her phone', () => {
  let world: ClosureWorld;
  let current: string;
  let older: string;

  beforeAll(async () => {
    world = await startClosureWorld();
    ({ clientId: current } = await world.newClient('Laura Celular'));
    ({ clientId: older } = await world.newClient('Marta Celular'));
    await world.prisma.client.update({
      where: { id: current },
      data: { phone: '+591 70010001' },
    });
    // Saved before the numbers had one shape.
    await world.prisma.client.update({
      where: { id: older },
      data: { phone: '700-20002' },
    });
  });
  afterAll(async () => {
    await world?.stop();
  });

  const found = async (query: string, clientId: string) => {
    const staff = await createAssistantClientRepository(
      world.prisma,
    ).searchClients({ query, limit: 50 });
    const web = await createPrismaAdministratorClients(world.prisma).list({
      page: 1,
      pageSize: 50,
      query,
      today: boliviaDate(closureNow),
      now: closureNow,
    });
    const promotions = await createPrismaPromotionContacts(world.prisma).list({
      page: 1,
      pageSize: 50,
      query,
    });
    return {
      staff: staff.some(({ id }) => id === clientId),
      web: web.items.some(({ id }) => id === clientId),
      promotions: promotions.items.some(({ id }) => id === clientId),
    };
  };
  const both = { staff: true, web: true, promotions: true };
  const neither = { staff: false, web: false, promotions: false };

  it.each([
    '70010001',
    '+591 70010001',
    '+591 700 10001',
    '+59170010001',
    '59170010001',
    '700 10001',
    '700-10001',
    '10001',
  ])('«%s» finds her', async (query) => {
    await expect(found(query, current)).resolves.toEqual(both);
    await expect(found(query, older)).resolves.toEqual(neither);
  });

  it.each(['+591 70020002', '59170020002', '70020002', '700 20002'])(
    '«%s» finds a number saved without its country',
    async (query) => {
      await expect(found(query, older)).resolves.toEqual(both);
    },
  );

  it('a name with a number in it is not read as a phone', async () => {
    await expect(found('Laura 70010001', current)).resolves.toEqual(neither);
    await expect(found('Laura', current)).resolves.toEqual(both);
  });
});

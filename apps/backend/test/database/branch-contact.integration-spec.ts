import { createPrismaCatalogAdministration } from '../../src/booking/administration/prisma-catalog-administration';
import { createPrismaCatalogLists } from '../../src/booking/administration/prisma-catalog-lists';
import { createCatalogRepository } from '../../src/booking/catalog/prisma-catalog-repository';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const achumaniMaps = 'https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7?g_st=ic';

const achumaniReview = 'https://g.page/r/CdEfGh123/review';

// «El estudio» (follow-up 332): an Administrator keeps each Branch's Maps
// link and WhatsApp numbers; the client app reads them with the Branches.
describe('Branch contact on PostgreSQL', () => {
  let world: EvaluationTestWorld;
  const catalog = () =>
    createPrismaCatalogAdministration(world.prisma, { now: () => fixtureNow });
  const administrator = () => world.principalOf('paola.mendoza@example.com');

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('saves the Maps link and numbers, replaces the numbers, and shows them to the client', async () => {
    const created = await catalog().createBranch(
      {
        name: 'Achumani contacto',
        address: 'Av. García Lanza esq. calle 9, N.º 80, frente a Farmacorp',
        mapsUrl: achumaniMaps,
        reviewUrl: achumaniReview,
        whatsappNumbers: [{ phone: '+59169041516', label: null }],
      },
      await administrator(),
    );
    expect(created).toMatchObject({
      mapsUrl: achumaniMaps,
      reviewUrl: achumaniReview,
      whatsappNumbers: [{ phone: '+59169041516', label: null }],
    });

    const renamed = await catalog().updateBranch(
      { branchId: created.id, name: 'Achumani', address: created.address },
      await administrator(),
    );
    expect(renamed.reviewUrl).toBe(achumaniReview);
    expect(renamed.whatsappNumbers).toEqual([
      { phone: '+59169041516', label: null },
    ]);

    const updated = await catalog().updateBranch(
      {
        branchId: created.id,
        name: 'Achumani',
        address: created.address,
        mapsUrl: null,
        whatsappNumbers: [
          { phone: '+59170000002', label: 'Recepción' },
          { phone: '+59169041516', label: 'Instructora' },
        ],
      },
      await administrator(),
    );
    expect(updated).toMatchObject({
      mapsUrl: null,
      whatsappNumbers: [
        { phone: '+59170000002', label: 'Recepción' },
        { phone: '+59169041516', label: 'Instructora' },
      ],
    });
    await expect(
      world.prisma.branchWhatsappNumber.count({
        where: { branchId: created.id, archivedAt: { not: null } },
      }),
    ).resolves.toBe(1);

    const page = await createPrismaCatalogLists(world.prisma).listBranches(
      { status: 'active', page: 1, pageSize: 100 },
      await administrator(),
    );
    expect(page.items.find((branch) => branch.id === created.id)).toMatchObject(
      { whatsappNumbers: updated.whatsappNumbers },
    );
    const forClients = await createCatalogRepository(
      world.prisma,
    ).listBranches();
    expect(forClients.find((branch) => branch.id === created.id)).toEqual({
      id: created.id,
      name: 'Achumani',
      address: created.address,
      mapsUrl: null,
      reviewUrl: achumaniReview,
      whatsappNumbers: updated.whatsappNumbers,
    });
  });
});

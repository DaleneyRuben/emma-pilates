import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import {
  readRecommendations,
  recomputeRecommendations,
} from '../../src/studio/prisma-recommendations';
import { recomputeStudioFacts } from '../../src/studio/prisma-studio-facts';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';
import { clientWithPlan } from './recommendation-test-support';

const month = new Date('2027-01-01T00:00:00.000Z');
const at = (day: string) => new Date(`2027-01-${day}T13:00:00.000Z`);

// Inicio and Informes say «tiene un plan vigente y no reservó este mes»: it
// has to be true on the day it is read.
describe('the Clients with a Plan in force who did not book', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;

  beforeEach(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
  });
  afterEach(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const listedOn = async (now: Date) => {
    await recomputeStudioFacts(prisma, { month, now: () => now });
    await recomputeRecommendations(prisma, { month, today: now });
    return (await readRecommendations(prisma, { month }))
      .filter(({ state }) => state === 'new')
      .map(({ clientName }) => clientName)
      .sort();
  };

  it('are those whose Plan has started and has not ended, day by day', async () => {
    await clientWithPlan(
      prisma,
      { startsOn: '2026-12-05', endsOn: '2027-01-03' },
      'Paola terminó',
    );
    await clientWithPlan(
      prisma,
      { startsOn: '2027-01-10', endsOn: '2027-02-08' },
      'Celia vigente',
    );
    await clientWithPlan(
      prisma,
      { startsOn: '2027-01-29', endsOn: '2027-02-27' },
      'Flor empieza',
    );
    await prisma.client.create({
      data: { name: 'Nora sin plan', referralCode: 'NORA' },
    });

    await expect(listedOn(at('03'))).resolves.toEqual(['Paola terminó']);
    await expect(listedOn(at('20'))).resolves.toEqual(['Celia vigente']);
    await expect(listedOn(at('29'))).resolves.toEqual([
      'Celia vigente',
      'Flor empieza',
    ]);
    // Eight in the evening of the 3rd in La Paz is already the 4th elsewhere.
    await expect(
      listedOn(new Date('2027-01-04T00:30:00.000Z')),
    ).resolves.toEqual(['Paola terminó']);
  });

  it('are nobody while booking has not opened', async () => {
    await clientWithPlan(
      prisma,
      { startsOn: '2027-01-10', endsOn: '2027-02-08' },
      'Celia vigente',
    );
    // The studio of the specs opened in 2020; this one still waits.
    const trigger = 'studio_settings_versions_reject_update_or_delete';
    await context.pool.query(`
      ALTER TABLE booking.studio_settings_versions DISABLE TRIGGER ${trigger};
      UPDATE booking.studio_settings_versions SET opening_date = '2027-01-25';
      ALTER TABLE booking.studio_settings_versions ENABLE TRIGGER ${trigger};`);

    await expect(listedOn(at('20'))).resolves.toEqual([]);
    await expect(listedOn(at('25'))).resolves.toEqual(['Celia vigente']);
  });
});

import {
  readAdministratorClient,
  updateAdministratorClientProfile,
} from '../../src/booking/clients/administrator-clients';
import { createPrismaAdministratorClients } from '../../src/booking/clients/prisma-administrator-clients';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const lucia = deterministicId('client:lucia');

// IDN-009: AW22 «Editar perfil» writes the Client row and one audit record
// naming the changed fields, never their values (ADR-0055).
describe('Client profile corrections on PostgreSQL', () => {
  let world: EvaluationTestWorld;
  const dependencies = () => ({
    directory: createPrismaAdministratorClients(world.prisma),
    now: () => fixtureNow,
  });

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('saves the Coordinator’s correction and audits it with her Role', async () => {
    const coordinator = await world.principalOf('carolina.rivas@example.com');

    await expect(
      updateAdministratorClientProfile(
        { clientId: lucia, name: ' Lucía Fernández Paz ', phone: '' },
        coordinator,
        dependencies(),
      ),
    ).resolves.toMatchObject({ name: 'Lucía Fernández Paz', phone: null });

    await expect(
      world.prisma.auditRecord.findFirstOrThrow({
        where: { actionCode: 'client.profile_corrected', targetId: lucia },
        select: { actorRole: true, metadata: true, targetType: true },
      }),
    ).resolves.toEqual({
      actorRole: 'COORDINATOR',
      targetType: 'client',
      metadata: { changedFields: ['name', 'phone'] },
    });
    const detail = await readAdministratorClient(
      { clientId: lucia },
      coordinator,
      dependencies(),
    );
    expect(detail.name).toBe('Lucía Fernández Paz');
    expect(detail.creditAvailableCentavos).toBe(0);
  });

  // Owner, 2026-12-31 (V09-11): only what the form changed is saved.
  it('keeps the phone she changed meanwhile when only the name is corrected', async () => {
    const coordinator = await world.principalOf('carolina.rivas@example.com');
    await world.prisma.client.update({
      where: { id: lucia },
      data: { phone: '+591 70099999' },
    });

    await expect(
      updateAdministratorClientProfile(
        { clientId: lucia, name: 'Lucía Paz' },
        coordinator,
        dependencies(),
      ),
    ).resolves.toMatchObject({ name: 'Lucía Paz', phone: '+591 70099999' });
    await expect(
      updateAdministratorClientProfile(
        { clientId: lucia, phone: '70088888' },
        coordinator,
        dependencies(),
      ),
    ).resolves.toMatchObject({ name: 'Lucía Paz', phone: '+591 70088888' });
  });

  it('marks that she does not want promotions, keeps the day, and audits each change', async () => {
    const coordinator = await world.principalOf('carolina.rivas@example.com');
    const at = (day: number) =>
      new Date(fixtureNow.getTime() + day * 86_400_000);
    const { name, phone } = await world.prisma.client.findUniqueOrThrow({
      where: { id: lucia },
      select: { name: true, phone: true },
    });
    const save = (day: number, promotionsRefused?: boolean) =>
      updateAdministratorClientProfile(
        {
          clientId: lucia,
          name,
          phone,
          ...(promotionsRefused === undefined ? {} : { promotionsRefused }),
        },
        coordinator,
        { ...dependencies(), now: () => at(day) },
      );
    const refusedAt = async () =>
      (
        await world.prisma.client.findUniqueOrThrow({
          where: { id: lucia },
          select: { promotionsRefusedAt: true },
        })
      ).promotionsRefusedAt;

    await expect(save(1, true)).resolves.toMatchObject({
      promotionsRefused: true,
    });
    // Saving again, or from a version that does not know the mark, keeps it.
    await save(2, true);
    await save(3);
    await expect(refusedAt()).resolves.toEqual(at(1));
    await expect(save(4, false)).resolves.toMatchObject({
      promotionsRefused: false,
    });
    await expect(refusedAt()).resolves.toBeNull();

    const audits = await world.prisma.auditRecord.findMany({
      where: {
        actionCode: 'client.profile_corrected',
        targetId: lucia,
        occurredAt: { gte: at(1) },
      },
      orderBy: { occurredAt: 'asc' },
      select: { actorAccountId: true, metadata: true },
    });
    expect(audits.map(({ actorAccountId }) => actorAccountId)).toEqual(
      Array(4).fill(coordinator.accountId),
    );
    expect(audits.map(({ metadata }) => metadata)).toEqual([
      { changedFields: ['promotions'], promotionsRefused: true },
      { changedFields: [] },
      { changedFields: [] },
      { changedFields: ['promotions'], promotionsRefused: false },
    ]);
  });
});

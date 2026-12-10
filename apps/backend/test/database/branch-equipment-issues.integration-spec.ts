import { BackOfficeError } from '../../src/back-office/back-office-errors';
import { createPrismaEquipment } from '../../src/back-office/equipment/prisma-equipment';
import { createPrismaSessionEquipment } from '../../src/back-office/equipment/prisma-session-equipment';
import {
  branchIdOf,
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const codeOf = (work: Promise<unknown>) =>
  work.then(
    () => 'none',
    (error: unknown) =>
      error instanceof BackOfficeError ? error.code : String(error),
  );

// Staff usability 1.3 and 3.9: a Trainer or an Assistant reports a fault
// from her Perfil, at one of her Branches, without a Session.
describe('a fault reported from a Branch', () => {
  let world: EvaluationTestWorld;
  const now = () => fixtureNow;
  const centro = branchIdOf('centro');
  const equipment = () => createPrismaSessionEquipment(world.prisma, { now });
  let reformerId = '';

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    reformerId = (
      await createPrismaEquipment(world.prisma, { now }).createEquipment(
        { branchId: centro, kind: 'reformer', number: 7 },
        await world.principalOf('paola.mendoza@example.com'),
      )
    ).id;
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('lets the Assistant and a Trainer of the Branch list and report', async () => {
    const camila = await world.principalOf('camila.rojas@example.com');
    const listed = await equipment().listBranchEquipment(
      { branchId: centro },
      camila,
    );
    expect(listed.branchId).toBe(centro);
    expect(listed.types.flatMap((type) => type.units)).toContainEqual(
      expect.objectContaining({ id: reformerId }),
    );

    const issue = await equipment().reportBranchIssue(
      {
        branchId: centro,
        equipmentId: reformerId,
        description: 'Se cortó un resorte',
        outOfService: true,
      },
      await world.principalOf('emma.vargas@example.com'),
    );
    expect(issue).toMatchObject({ description: 'Se cortó un resorte' });
    await expect(
      world.prisma.notification.count({
        where: {
          type: 'equipment_issue_reported',
          businessEventKey: `equipment-issue-reported:${issue.id}`,
        },
      }),
    ).resolves.toBeGreaterThan(0);
  });

  it('refuses a Branch that is not hers, and every other role', async () => {
    const report = (email: string) =>
      world.principalOf(email).then((principal) =>
        equipment().reportBranchIssue(
          {
            branchId: centro,
            equipmentId: reformerId,
            description: 'Ruido',
            outOfService: false,
          },
          principal,
        ),
      );
    for (const email of [
      'andrea.suarez@example.com',
      'gabriela.flores@example.com',
    ]) {
      await expect(codeOf(report(email))).resolves.toBe(
        'back_office_access_denied',
      );
    }
    await expect(
      codeOf(
        world
          .principalOf('andrea.suarez@example.com')
          .then((principal) =>
            equipment().listBranchEquipment({ branchId: centro }, principal),
          ),
      ),
    ).resolves.toBe('back_office_access_denied');
  });

  it('refuses a Branch the studio has archived', async () => {
    const urubo = branchIdOf('urubo');
    await world.prisma.branch.update({
      where: { id: urubo },
      data: { archivedAt: fixtureNow },
    });
    await expect(
      codeOf(
        world
          .principalOf('emma.vargas@example.com')
          .then((principal) =>
            equipment().listBranchEquipment({ branchId: urubo }, principal),
          ),
      ),
    ).resolves.toBe('branch_archived');
  });
});

import { createPrismaEquipment } from '../../src/back-office/equipment/prisma-equipment';
import { createPrismaEquipmentStocks } from '../../src/back-office/equipment/prisma-equipment-stocks';
import { createPrismaEquipmentTypes } from '../../src/back-office/equipment/prisma-equipment-types';
import { createPrismaSessionEquipment } from '../../src/back-office/equipment/prisma-session-equipment';
import {
  branchIdOf,
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const hour = 60 * 60 * 1_000;

// Owner, 2026-11-28 (E-H06, placement A): a Trainer's fault report tells
// every active Administrator and Coordinator, with the unit or the count.
describe('the notice of a new equipment fault', () => {
  let world: EvaluationTestWorld;
  const now = () => fixtureNow;
  const centro = branchIdOf('centro');
  const sessionEquipment = () =>
    createPrismaSessionEquipment(world.prisma, { now });
  const emma = () => world.principalOf('emma.vargas@example.com');
  let sessionId = '';
  let reformerId = '';
  let balonesId = '';

  const noticesOf = (email: string) =>
    world.prisma.notification.findMany({
      where: { account: { email }, type: 'equipment_issue_reported' },
      orderBy: { createdAt: 'asc' },
      select: {
        category: true,
        title: true,
        message: true,
        destinationType: true,
        destinationId: true,
        businessEventKey: true,
      },
    });

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    const paola = await world.principalOf('paola.mendoza@example.com');
    balonesId = (
      await createPrismaEquipmentTypes(world.prisma, { now }).createType(
        { name: 'Balones', tracking: 'quantity' },
        paola,
      )
    ).id;
    await createPrismaEquipmentStocks(world.prisma, { now }).setStockQuantity(
      { branchId: centro, typeId: balonesId, quantity: 12 },
      paola,
    );
    reformerId = (
      await createPrismaEquipment(world.prisma, { now }).createEquipment(
        { branchId: centro, kind: 'reformer', number: 2 },
        paola,
      )
    ).id;
    const [classType, trainer] = await Promise.all([
      world.prisma.classType.findFirstOrThrow({
        where: { name: 'Reformer Pilates' },
      }),
      world.prisma.account.findFirstOrThrow({
        where: { email: 'emma.vargas@example.com' },
      }),
    ]);
    const start = new Date('2026-12-02T13:00:00.000Z');
    sessionId = (
      await world.prisma.session.create({
        data: {
          branchId: centro,
          classTypeId: classType.id,
          trainerStaffMemberId: trainer.staffMemberId!,
          startsAt: start,
          endsAt: new Date(start.getTime() + hour),
          capacity: 8,
        },
      })
    ).id;
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('names the unit, the Trainer and what she wrote, for the Administrator and the Coordinator', async () => {
    const issue = await sessionEquipment().reportSessionIssue(
      {
        sessionId,
        equipmentId: reformerId,
        description: 'No frena',
        outOfService: true,
      },
      await emma(),
    );

    const expected = {
      category: 'ANNOUNCEMENT',
      title: 'Nueva falla en Centro',
      message: 'Reformer 2 · Emma Vargas: «No frena»',
      destinationType: 'equipment_issues',
      destinationId: centro,
      businessEventKey: `equipment-issue-reported:${issue.id}`,
    };
    await expect(noticesOf('paola.mendoza@example.com')).resolves.toEqual([
      expected,
    ]);
    await expect(noticesOf('carolina.rivas@example.com')).resolves.toEqual([
      expected,
    ]);
    await expect(noticesOf('emma.vargas@example.com')).resolves.toEqual([]);
    await expect(noticesOf('camila.rojas@example.com')).resolves.toEqual([]);
  });

  it('names the type and how many are damaged', async () => {
    for (const quantity of [2, 1]) {
      await sessionEquipment().reportSessionIssue(
        { sessionId, typeId: balonesId, quantity, description: 'Se pincharon' },
        await emma(),
      );
    }

    const messages = (await noticesOf('paola.mendoza@example.com')).map(
      (notice) => notice.message,
    );
    expect(messages.slice(-2)).toEqual([
      'Balones · 2 dañados · Emma Vargas: «Se pincharon»',
      'Balones · 1 dañado · Emma Vargas: «Se pincharon»',
    ]);
  });

  it('tells a Coordinator of her own Branches only', async () => {
    const carolina = await world.prisma.account.findFirstOrThrow({
      where: { email: 'carolina.rivas@example.com' },
      select: { staffMemberId: true },
    });
    await world.prisma.staffBranchAssignment.create({
      data: {
        staffMemberId: carolina.staffMemberId!,
        branchId: branchIdOf('urubo'),
      },
    });
    const before = (await noticesOf('carolina.rivas@example.com')).length;

    await sessionEquipment().reportSessionIssue(
      { sessionId, typeId: balonesId, quantity: 1, description: 'Otro' },
      await emma(),
    );

    await expect(noticesOf('carolina.rivas@example.com')).resolves.toHaveLength(
      before,
    );
  });
});

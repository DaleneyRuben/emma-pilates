import { randomUUID } from 'node:crypto';
import { AdministrationError } from '../../src/booking/administration/administration-errors';
import { createPrismaCatalogAdministration } from '../../src/booking/administration/prisma-catalog-administration';
import { createPrismaScheduleAdministration } from '../../src/booking/administration/prisma-schedule-administration';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const daniela = deterministicId('staff-member:daniela');
const centro = deterministicId('branch:centro');

// Archiving a Class Type takes it off new classes; the ones already on the
// schedule are still held, so somebody else may have to teach them.
describe('a substitute for a class whose type was archived', () => {
  let world: EvaluationTestWorld;
  let substitute: string;
  const clock = { now: () => fixtureNow };
  const schedule = () =>
    createPrismaScheduleAdministration(world.prisma, clock);
  const administrator = () => world.principalOf('paola.mendoza@example.com');

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    const trainer = await world.prisma.staffMember.create({
      data: {
        name: 'Sustituta Prueba',
        role: 'TRAINER',
        branchAssignments: { create: { branchId: centro } },
      },
    });
    substitute = trainer.id;
  });
  afterAll(async () => {
    await world?.stop();
  });

  const singleClass = async (day: number, archived: boolean) => {
    const type = await world.prisma.classType.create({
      data: {
        name: `Taller ${randomUUID().slice(0, 6)}`,
        description: 'Una frase.',
        defaultCapacity: 8,
      },
    });
    const input = {
      branchId: centro,
      classTypeId: type.id,
      trainerStaffMemberId: daniela,
      startsAt: new Date(`2026-10-${day}T22:00:00.000-04:00`),
      durationMinutes: 50,
    };
    const session = await schedule().createSession(
      input,
      await administrator(),
    );
    if (archived) {
      await createPrismaCatalogAdministration(
        world.prisma,
        clock,
      ).archiveClassType({ classTypeId: type.id }, await administrator());
    }
    return { session, input };
  };

  it.each([
    ['active', 10, false],
    ['archived', 11, true],
  ])('is accepted when the type is %s', async (_, day, archived) => {
    const { session } = await singleClass(day, archived);

    await expect(
      schedule().updateSession(
        { sessionId: session.id, trainerStaffMemberId: substitute },
        await administrator(),
      ),
    ).resolves.toMatchObject({ trainerStaffMemberId: substitute });
  });

  it('is still refused when the trainer does not work at the branch', async () => {
    const { session } = await singleClass(12, true);
    const elsewhere = await world.prisma.staffMember.create({
      data: { name: 'De otra sede', role: 'TRAINER' },
    });

    await expect(
      schedule().updateSession(
        { sessionId: session.id, trainerStaffMemberId: elsewhere.id },
        await administrator(),
      ),
    ).rejects.toEqual(new AdministrationError('trainer_not_assignable'));
  });

  it('keeps an archived type off a new class', async () => {
    const { input } = await singleClass(13, true);

    await expect(
      schedule().createSession(
        { ...input, startsAt: new Date('2026-10-14T22:00:00.000-04:00') },
        await administrator(),
      ),
    ).rejects.toEqual(new AdministrationError('class_type_not_found'));
  });
});

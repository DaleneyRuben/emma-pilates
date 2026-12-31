import { createSalaryReminders } from '../../src/back-office/payroll/salary-reminders';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const laPaz = (iso: string, h: number) =>
  new Date(`${iso}T${String(h + 4).padStart(2, '0')}:00:00.000Z`);

// ADR-0116: every salary that can be paid is told to the Administrator once.
describe('«Sueldos por pagar»', () => {
  let world: EvaluationTestWorld;
  const paola = () => world.principalOf('paola.mendoza@example.com');
  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  describe('a salary released after another was announced', () => {
    const statement = (
      key: string,
      from: string,
      until: string,
      pending: boolean,
    ) =>
      world.prisma.payStatement.create({
        data: {
          staffMemberId: deterministicId(`staff-member:${key}`),
          month: new Date(`${from.slice(0, 7)}-01T00:00:00.000Z`),
          periodStart: new Date(`${from}T00:00:00.000Z`),
          periodEnd: new Date(`${until}T00:00:00.000Z`),
          totalCentavos: 6_500,
          lines: {
            create: [
              {
                kind: 'CLASS',
                detail: 'lun 4 · 10:00 · Centro · Reformer · 3 alumnas',
                amountCentavos: 6_500,
                position: 0,
              },
              ...(pending
                ? [
                    {
                      kind: 'ATTENDANCE_PENDING' as const,
                      detail:
                        'vie 15 · 19:00 · Centro · Reformer · Falta tomar asistencia',
                      amountCentavos: 0,
                      position: 1,
                    },
                  ]
                : []),
            ],
          },
        },
      });
    const run = (at: Date) =>
      createSalaryReminders(world.prisma, {
        now: () => at,
        record: recordNotification,
      }).execute();
    // What the redraft leaves once the missing Attendance is saved.
    const release = (id: string) =>
      world.prisma.payStatementLine.updateMany({
        where: { payStatementId: id, kind: 'ATTENDANCE_PENDING' },
        data: { kind: 'CLASS', amountCentavos: 6_500 },
      });
    const messages = async (from: Date) =>
      (
        await world.prisma.notification.findMany({
          where: {
            type: 'salaries_due',
            accountId: (await paola()).accountId,
            createdAt: { gte: from },
          },
          orderBy: { createdAt: 'asc' },
        })
      ).map((n) => n.message);

    it('names a salary released after another one was announced that day', async () => {
      await statement('daniela', '2027-01-11', '2027-01-16', false);
      const held = await statement('andrea', '2027-01-01', '2027-01-16', true);
      await run(laPaz('2027-01-16', 9));
      expect(await messages(laPaz('2027-01-16', 0))).toEqual([
        'Daniela ya se puede pagar',
      ]);
      await release(held.id);
      for (const day of ['17', '18', '19', '20', '21', '22', '23', '24', '25'])
        await run(laPaz(`2027-01-${day}`, 9));
      expect(await messages(laPaz('2027-01-17', 0))).toEqual([
        'Andrea ya se puede pagar',
      ]);
    });

    it('it is named when nothing else was announced that day', async () => {
      const held = await statement('andrea', '2027-04-01', '2027-04-16', true);
      await run(laPaz('2027-04-16', 9));
      await release(held.id);
      await run(laPaz('2027-04-17', 9));
      expect(await messages(laPaz('2027-04-01', 0))).toEqual([
        'Andrea ya se puede pagar',
      ]);
    });
  });
});

import { BackOfficeError } from '../../src/back-office/back-office-errors';
import { createPrismaOwnEarnings } from '../../src/back-office/payroll/prisma-own-earnings';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);

// Follow-up 339a, «Lo que ganaste por mes» (M10p): her own months only,
// read from her statements, nothing stored.
describe('own earnings', () => {
  let world: EvaluationTestWorld;
  const emmaId = deterministicId('staff-member:emma');
  // Thursday 17 June 2027, 09:00 in La Paz.
  const now = new Date('2027-06-17T13:00:00.000Z');
  const earnings = () =>
    createPrismaOwnEarnings(world.prisma, { now: () => now });

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    const statement = (from: string, until: string, detail: string) =>
      world.prisma.payStatement.create({
        data: {
          staffMemberId: emmaId,
          month: day(`${from.slice(0, 7)}-01`),
          periodStart: day(from),
          periodEnd: day(until),
          totalCentavos: 6_500,
          lines: {
            create: [
              {
                kind: 'CLASS',
                detail: `${detail} · 10:00 · Centro · Reformer · 3 alumnas`,
                amountCentavos: 6_500,
                position: 0,
              },
            ],
          },
        },
      });
    await statement('2027-05-01', '2027-06-01', 'lun 10 may');
    await statement('2027-06-14', '2027-06-21', 'mar 15 jun');
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('reads her month and lists the earlier ones', async () => {
    const emma = await world.principalOf('emma.vargas@example.com');
    await expect(
      earnings().readMonth(day('2027-06-01'), emma),
    ).resolves.toMatchObject({
      totalCentavos: 6_500,
      paidCentavos: 0,
      periods: [{ label: 'Semana 14–20 jun', standing: 'running' }],
    });
    await expect(earnings().listMonths(emma)).resolves.toMatchObject([
      { month: day('2027-05-01'), totalCentavos: 6_500 },
    ]);
  });

  // Audit finding 2-191: until the 8th a renewal may still change it.
  it('leaves the renewal bonus out until the day it is decided', async () => {
    const coordinator = await world.principalOf('carolina.rivas@example.com');
    await world.prisma.payStatement.create({
      data: {
        staffMemberId: deterministicId('staff-member:carolina'),
        month: day('2027-05-01'),
        periodStart: day('2027-05-01'),
        periodEnd: day('2027-06-01'),
        totalCentavos: 390_000,
        lines: {
          create: [
            {
              kind: 'BASE',
              detail: 'Base',
              amountCentavos: 350_000,
              position: 0,
            },
            {
              kind: 'BONUS',
              detail: 'Bono de renovación',
              amountCentavos: 40_000,
              position: 1,
            },
          ],
        },
      },
    });
    const readOn = async (date: string) => {
      const at = () => new Date(`${date}T13:00:00.000Z`);
      const own = createPrismaOwnEarnings(world.prisma, { now: at });
      const [month, [earlier], [statement]] = await Promise.all([
        own.readMonth(day('2027-05-01'), coordinator),
        own.listMonths(coordinator),
        createPrismaPayStatements(world.prisma, {
          now: at,
          factsOfMonth: () => Promise.reject(new Error('not read')),
        }).listOwnStatements(coordinator),
      ]);
      return {
        month: month.totalCentavos,
        bonus: month.concepts?.at(-1)?.amountCentavos,
        earlier: [earlier.totalCentavos, earlier.bonusesCentavos],
        decidedOn: earlier.bonusDecidedOn,
        statement: statement.totalCentavos,
        lines: statement.lines.map((line) => line.kind),
      };
    };

    await expect(readOn('2027-06-07')).resolves.toEqual({
      month: 350_000,
      bonus: null,
      earlier: [350_000, 0],
      decidedOn: day('2027-06-08'),
      statement: 350_000,
      lines: ['base'],
    });
    await expect(readOn('2027-06-08')).resolves.toEqual({
      month: 390_000,
      bonus: 40_000,
      earlier: [390_000, 40_000],
      decidedOn: null,
      statement: 390_000,
      lines: ['base', 'bonus'],
    });
  });

  it('is only for a paid Staff Member', async () => {
    const admin = await world.principalOf('paola.mendoza@example.com');
    await expect(earnings().listMonths(admin)).rejects.toBeInstanceOf(
      BackOfficeError,
    );
  });
});

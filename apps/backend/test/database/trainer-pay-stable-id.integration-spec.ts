import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import {
  emmaClassAt,
  emmaId,
  payStatementsAt,
  saveAttended,
} from './trainer-pay-test-class';

// iPad R-2b: the tablet keeps a statement selected by its id. A redraft of
// the same period for the same Staff Member updates that draft in place, so
// it never reads «Este pago ya no está» after an Attendance save.
describe('a redrafted pay statement keeps its id', () => {
  let world: EvaluationTestWorld;
  let admin: AuthenticatedPrincipal;
  let emma: AuthenticatedPrincipal;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    admin = await world.principalOf('paola.mendoza@example.com');
    emma = await world.principalOf('emma.vargas@example.com');
  });

  afterAll(async () => {
    await world?.stop();
  });

  const emmaOn = async (day: { from: Date; until: Date }, now: Date) =>
    (await payStatementsAt(world, now).listStatements(day, admin)).find(
      (row) => row.staffMemberId === emmaId,
    );

  it('keeps the draft id across an attendance save and an administrator redraft', async () => {
    // Tuesday 2 November 2027, 10:00 in Bolivia.
    const { session, booking } = await emmaClassAt(
      world,
      new Date('2027-11-02T14:00:00.000Z'),
    );
    const day = {
      from: new Date('2027-11-02T00:00:00.000Z'),
      until: new Date('2027-11-03T00:00:00.000Z'),
    };
    const afterClass = new Date('2027-11-02T16:00:00.000Z');
    await payStatementsAt(world, afterClass).draftPeriodAsAdministrator(
      day,
      admin,
    );
    const drafted = await emmaOn(day, afterClass);
    expect(drafted).toMatchObject({
      lines: [expect.objectContaining({ kind: 'attendance_pending' })],
    });

    await saveAttended(world, afterClass, emma, session.id, booking.id);
    const saved = await emmaOn(day, afterClass);
    expect(saved).toMatchObject({
      id: drafted!.id,
      lines: [expect.objectContaining({ kind: 'attendance_in_review' })],
    });

    await world.prisma.bookingArrival.create({
      data: {
        bookingId: booking.id,
        recordedByAccountId: admin.accountId,
        recordedAt: session.startsAt,
      },
    });
    await payStatementsAt(world, afterClass).draftPeriodAsAdministrator(
      day,
      admin,
    );
    expect(await emmaOn(day, afterClass)).toMatchObject({
      id: drafted!.id,
      lines: [expect.objectContaining({ kind: 'class' })],
    });
    const lines = await world.prisma.payStatementLine.findMany({
      where: { payStatementId: drafted!.id },
      select: { kind: true, deletedAt: true },
    });
    expect(lines.filter((line) => line.deletedAt === null)).toEqual([
      expect.objectContaining({ kind: 'CLASS' }),
    ]);
    expect(lines).toHaveLength(3);
  });
});

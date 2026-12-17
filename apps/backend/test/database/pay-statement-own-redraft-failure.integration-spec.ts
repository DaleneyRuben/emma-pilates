import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { payTrainerBy } from './taught-class-support';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import { emmaClassAt, payStatementsAt } from './trainer-pay-test-class';

// Review finding 3 (PR #447): «Mis pagos» redrafts her open statement first.
// The redraft is a courtesy the hourly worker repeats, so its failure is
// logged and swallowed, never a 500 on her list.
describe('her own statements when the redraft fails', () => {
  let world: EvaluationTestWorld;
  let admin: AuthenticatedPrincipal;
  let emma: AuthenticatedPrincipal;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    // AFT-027: a day is a statement of its own when she is paid daily.
    await payTrainerBy(
      world,
      deterministicId('staff-member:emma'),
      'DAILY',
      '2027-01-01',
    );
    admin = await world.principalOf('paola.mendoza@example.com');
    emma = await world.principalOf('emma.vargas@example.com');
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('lists her statements even when the redraft throws', async () => {
    await emmaClassAt(world, new Date('2027-11-16T12:00:00.000Z'));
    const day = {
      from: new Date('2027-11-16T00:00:00.000Z'),
      until: new Date('2027-11-17T00:00:00.000Z'),
    };
    const afternoon = new Date('2027-11-16T18:00:00.000Z');
    await payStatementsAt(world, afternoon).draftPeriodAsAdministrator(
      day,
      admin,
    );
    const failing = payStatementsAt(world, afternoon, () =>
      Promise.reject(new Error('facts unavailable')),
    );

    const own = await failing.listOwnStatements(emma);
    expect(own).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ periodStart: day.from, state: 'draft' }),
      ]),
    );
  });
});

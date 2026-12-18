import { changeStaffRole, createStaffMember } from './staff-management';
import { parseCreateStaffMember } from './staff-management.dto';
import {
  administrator,
  createTransaction,
  dependencies,
  record,
  rejectsWith,
  resetIds,
} from './staff-management-test-support';

// Tuesday 23 September 2026 in Bolivia (the support's `now`).
const today = new Date('2026-09-23T00:00:00.000Z');

const command = {
  name: 'Andrea Suárez',
  email: 'andrea@example.com',
  phone: null,
  role: 'trainer' as const,
  branchIds: ['centro'],
};

// AFT-026 (follow-up 339a, owner answer 5): the Administrator picks a new
// Instructora's pay period when she creates her, Mensual unless changed.
describe('a new Trainer’s pay period', () => {
  beforeEach(resetIds);

  it('starts her on the period chosen, from the day she is created', async () => {
    const transaction = createTransaction();
    await createStaffMember(
      { ...command, payPeriod: 'WEEKLY' },
      administrator,
      dependencies(transaction),
    );
    expect(transaction.createPendingStaffMember).toHaveBeenCalledWith(
      expect.objectContaining({
        payPeriod: { period: 'WEEKLY', effectiveFrom: today },
      }),
    );
  });

  it('starts her monthly when none is chosen', async () => {
    const transaction = createTransaction();
    await createStaffMember(command, administrator, dependencies(transaction));
    expect(transaction.createPendingStaffMember).toHaveBeenCalledWith(
      expect.objectContaining({
        payPeriod: { period: 'MONTHLY', effectiveFrom: today },
      }),
    );
  });

  it('gives no period to other roles and refuses one sent for them', async () => {
    const transaction = createTransaction();
    await createStaffMember(
      { ...command, role: 'assistant' },
      administrator,
      dependencies(transaction),
    );
    expect(transaction.createPendingStaffMember).toHaveBeenCalledWith(
      expect.objectContaining({ payPeriod: null }),
    );

    await rejectsWith(
      createStaffMember(
        { ...command, role: 'coordinator', branchIds: [], payPeriod: 'WEEKLY' },
        administrator,
        dependencies(createTransaction()),
      ),
      'pay_period_trainer_only',
    );
  });

  it('starts a Staff Member made a Trainer monthly from that day', async () => {
    const transaction = createTransaction({
      findStaffMember: jest
        .fn()
        .mockResolvedValue(
          record({ role: 'assistant', branchIds: ['centro'] }),
        ),
    });
    await changeStaffRole(
      { staffMemberId: 'staff-1', role: 'trainer', branchIds: ['centro'] },
      administrator,
      dependencies(transaction),
    );
    expect(transaction.setRole).toHaveBeenCalledWith({
      staffMemberId: 'staff-1',
      role: 'trainer',
      monthlyPayFrom: today,
    });
  });

  it('reads the period from the request', () => {
    const sent = {
      ...command,
      branchIds: ['6f1c2d3e-4a5b-4c6d-8e7f-0a1b2c3d4e5f'],
    };
    expect(
      parseCreateStaffMember({ ...sent, payPeriod: 'SEMIMONTHLY' }),
    ).toMatchObject({ payPeriod: 'SEMIMONTHLY' });
    expect(parseCreateStaffMember({ ...sent, payPeriod: 'YEARLY' })).toBeNull();
  });
});

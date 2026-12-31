import { createStaffMember } from './staff-management';
import { parseCreateStaffMember } from './staff-management.dto';
import {
  administrator,
  createTransaction,
  dependencies,
  rejectsWith,
  resetIds,
} from './staff-management-test-support';

const command = {
  name: 'Gabriela Soto',
  email: 'gabriela@example.com',
  phone: null,
  role: 'nutritionist' as const,
  branchIds: ['centro'],
};

// V12-5 (owner, 2026-12-30): invited without an amount, a Nutritionist held
// Evaluations nobody owed her for.
describe('a new Nutritionist’s pay per Evaluation', () => {
  beforeEach(resetIds);

  it('starts the amount from the month she is invited, by who invited her', async () => {
    const transaction = createTransaction();
    await createStaffMember(
      { ...command, evaluationPayCentavos: 5_000 },
      administrator,
      dependencies(transaction),
    );
    expect(transaction.createPendingStaffMember).toHaveBeenCalledWith(
      expect.objectContaining({
        evaluationPay: {
          amountCentavos: 5_000,
          effectiveFrom: new Date('2026-09-01T00:00:00.000Z'),
          createdByAccountId: administrator.accountId,
        },
      }),
    );
    expect(transaction.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        actionCode: 'staff_member.created',
        metadata: expect.objectContaining({
          evaluationPayCentavos: 5_000,
        }) as unknown,
      }),
    );
  });

  it('still invites her without one, as an older web does', async () => {
    const transaction = createTransaction();
    await createStaffMember(command, administrator, dependencies(transaction));
    expect(transaction.createPendingStaffMember).toHaveBeenCalledWith(
      expect.objectContaining({ evaluationPay: null }),
    );
  });

  it('refuses an amount for any other Role', async () => {
    const transaction = createTransaction();
    await rejectsWith(
      createStaffMember(
        { ...command, role: 'assistant', evaluationPayCentavos: 5_000 },
        administrator,
        dependencies(transaction),
      ),
      'evaluation_pay_nutritionist_only',
    );
    expect(transaction.createPendingStaffMember).not.toHaveBeenCalled();
  });

  it.each([0, -1, 10.5, 100_000_001])('reads no amount of %s', (amount) => {
    expect(
      parseCreateStaffMember({
        ...command,
        branchIds: ['5b1f8c0e-6f0a-4a3e-9d3c-0d5f0f5b7a11'],
        evaluationPayCentavos: amount,
      }),
    ).toBeNull();
  });
});

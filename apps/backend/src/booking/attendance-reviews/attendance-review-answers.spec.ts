import { AdministrationError } from '../administration/administration-errors';
import { answerChange, reopenChange } from './attendance-review-answers';

const staff = (role: 'administrator' | 'coordinator') => ({
  accountId: `${role}-account`,
  authenticationSessionId: 'session',
  identity: {
    kind: 'staff' as const,
    staffMemberId: role,
    role,
    branchIds: [],
  },
});
const administrator = staff('administrator');

const codeOf = (work: () => unknown): string => {
  try {
    work();
    return 'returned';
  } catch (error) {
    return error instanceof AdministrationError ? error.code : String(error);
  }
};

// Staff usability scenario 6: only the Administrator answers «Sí vino» or
// «No vino», and reopens an answer while the class is not paid.
describe('attendance review answers', () => {
  it('records the first answer and repeats nothing', () => {
    expect(
      answerChange(
        administrator,
        { answer: null, paid: false },
        'nobody_attended',
      ),
    ).toBe('answer');
    expect(
      answerChange(
        administrator,
        { answer: 'nobody_attended', paid: false },
        'nobody_attended',
      ),
    ).toBe('nothing');
  });

  it('refuses another answer before a reopen, and the Coordinator', () => {
    expect(
      codeOf(() =>
        answerChange(
          administrator,
          { answer: 'nobody_attended', paid: false },
          'someone_attended',
        ),
      ),
    ).toBe('attendance_review_answered');
    expect(
      codeOf(() =>
        answerChange(
          staff('coordinator'),
          { answer: null, paid: false },
          'someone_attended',
        ),
      ),
    ).toBe('administration_access_denied');
  });

  it('reopens an answered review until the class is paid', () => {
    expect(
      reopenChange(administrator, { answer: 'someone_attended', paid: false }),
    ).toBe('reopen');
    expect(reopenChange(administrator, { answer: null, paid: false })).toBe(
      'nothing',
    );
    expect(
      codeOf(() =>
        reopenChange(administrator, { answer: 'someone_attended', paid: true }),
      ),
    ).toBe('attendance_review_paid');
  });
});

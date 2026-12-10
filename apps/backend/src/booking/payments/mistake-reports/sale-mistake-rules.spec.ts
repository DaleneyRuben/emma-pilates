import { AdministrationError } from '../../administration/administration-errors';
import { reportChange } from './sale-mistake-rules';

const staff = (
  role: 'assistant' | 'coordinator' | 'administrator' | 'trainer',
  accountId = `${role}-account`,
) => ({
  accountId,
  authenticationSessionId: 'session',
  identity: {
    kind: 'staff' as const,
    staffMemberId: role,
    role,
    branchIds: [],
  },
});

const sale = (changed: Partial<Parameters<typeof reportChange>[1]> = {}) => ({
  submittedByAccountId: 'assistant-account',
  state: 'confirmed' as const,
  reported: false,
  ...changed,
});

const codeOf = (work: () => unknown): string => {
  try {
    work();
    return 'returned';
  } catch (error) {
    return error instanceof AdministrationError ? error.code : String(error);
  }
};

// Staff usability 3.7 (owner, 2026-12-05): «¿Te equivocaste? Avisar a
// administración» for the seller; voiding stays on the web.
describe('sale mistake reports', () => {
  it('lets the seller and the Administrator report once', () => {
    expect(reportChange(staff('assistant'), sale(), 'Cobré otro plan')).toEqual(
      { change: 'report', reason: 'Cobré otro plan' },
    );
    expect(reportChange(staff('administrator'), sale(), ' x ')).toEqual({
      change: 'report',
      reason: 'x',
    });
    expect(
      reportChange(staff('assistant'), sale({ reported: true }), 'otra vez'),
    ).toEqual({ change: 'nothing', reason: 'otra vez' });
  });

  it('refuses another seller, a Trainer, a voided sale, and no reason', () => {
    expect(codeOf(() => reportChange(staff('coordinator'), sale(), 'x'))).toBe(
      'administration_access_denied',
    );
    expect(
      codeOf(() =>
        reportChange(staff('trainer', 'assistant-account'), sale(), 'x'),
      ),
    ).toBe('administration_access_denied');
    expect(
      codeOf(() =>
        reportChange(staff('assistant'), sale({ state: 'voided' }), 'x'),
      ),
    ).toBe('sale_mistake_closed');
    expect(codeOf(() => reportChange(staff('assistant'), sale(), '  '))).toBe(
      'sale_mistake_invalid',
    );
    expect(
      codeOf(() => reportChange(staff('assistant'), sale(), 'x'.repeat(501))),
    ).toBe('sale_mistake_invalid');
  });
});

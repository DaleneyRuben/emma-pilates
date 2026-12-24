import { BackOfficeError } from '../back-office-errors';
import { requireExplanation } from './cash-close-explanation-rules';

const codeOf = (work: () => unknown): string => {
  try {
    work();
    return 'resolved';
  } catch (error) {
    return error instanceof BackOfficeError ? error.code : String(error);
  }
};

const explain = (
  reason: Parameters<typeof requireExplanation>[0]['reason'],
  differenceCentavos: number,
  detail: string | null = null,
) => requireExplanation({ reason, detail, differenceCentavos });

describe('cash close explanation rules (17B)', () => {
  it('takes the answers of a shortage only when money is missing', () => {
    for (const reason of ['wrong_change', 'paid_from_drawer'] as const) {
      expect(explain(reason, -1_000)).toEqual({ reason, detail: null });
      expect(codeOf(() => explain(reason, 550))).toBe(
        'invalid_back_office_value',
      );
    }
  });

  it('takes the answers of a surplus only when there is money left over', () => {
    for (const reason of ['overcharged', 'unrecorded_payment'] as const) {
      expect(explain(reason, 550)).toEqual({ reason, detail: null });
      expect(codeOf(() => explain(reason, -1_000))).toBe(
        'invalid_back_office_value',
      );
    }
  });

  it('takes «No sé qué pasó» and «Otra cosa» both ways', () => {
    for (const difference of [-1, 1]) {
      expect(explain('unknown', difference)).toEqual({
        reason: 'unknown',
        detail: null,
      });
      expect(explain('other', difference, '  Compré agua  ')).toEqual({
        reason: 'other',
        detail: 'Compré agua',
      });
    }
  });

  it('asks for the text of «Otra cosa», up to 500 letters, and for no other', () => {
    for (const detail of [null, '   ', 'x'.repeat(501)]) {
      expect(codeOf(() => explain('other', -1_000, detail))).toBe(
        'invalid_back_office_value',
      );
    }
    expect(explain('other', -1_000, 'x'.repeat(500)).detail).toHaveLength(500);
    expect(codeOf(() => explain('unknown', -1_000, 'Compré agua'))).toBe(
      'invalid_back_office_value',
    );
    expect(explain('unknown', -1_000, '  ').detail).toBeNull();
  });

  it('has nothing to explain when the drawer matches', () => {
    expect(codeOf(() => explain('unknown', 0))).toBe(
      'cash_close_without_difference',
    );
  });
});

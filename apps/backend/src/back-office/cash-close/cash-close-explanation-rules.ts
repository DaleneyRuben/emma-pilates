import { BackOfficeError } from '../back-office-errors';

// 17B, «¿Qué pasó?»: the answers when money is missing and when there is
// money left over. The database keeps the code; each screen writes its text.
const shortageReasons = ['wrong_change', 'paid_from_drawer'] as const;
const surplusReasons = ['overcharged', 'unrecorded_payment'] as const;

export const cashCloseExplanationReasons = [
  ...shortageReasons,
  ...surplusReasons,
  'unknown',
  'other',
] as const;

export type CashCloseExplanationReason =
  (typeof cashCloseExplanationReasons)[number];

const maximumDetailLength = 500;

const answersTheDifference = (
  reason: CashCloseExplanationReason,
  differenceCentavos: number,
): boolean => {
  const answersOfTheOtherSign: readonly CashCloseExplanationReason[] =
    differenceCentavos < 0 ? surplusReasons : shortageReasons;
  return !answersOfTheOtherSign.includes(reason);
};

export const requireExplanation = (input: {
  reason: CashCloseExplanationReason;
  detail: string | null;
  differenceCentavos: number;
}): { reason: CashCloseExplanationReason; detail: string | null } => {
  if (input.differenceCentavos === 0) {
    throw new BackOfficeError('cash_close_without_difference');
  }
  const detail = input.detail?.trim() ?? '';
  if (
    !answersTheDifference(input.reason, input.differenceCentavos) ||
    (input.reason === 'other') !== detail.length > 0 ||
    detail.length > maximumDetailLength
  ) {
    throw new BackOfficeError('invalid_back_office_value');
  }
  return { reason: input.reason, detail: detail === '' ? null : detail };
};

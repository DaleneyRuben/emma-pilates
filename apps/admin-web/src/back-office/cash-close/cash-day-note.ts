import type {
  CashCloseExplanationDtoReason,
  CashDayDto,
} from "@pilates/api-contracts";

const reasons: Record<
  Exclude<CashCloseExplanationDtoReason, "other">,
  string
> = {
  wrong_change: "Di mal el cambio",
  paid_from_drawer: "Pagué algo con la caja",
  overcharged: "Cobré de más",
  unrecorded_payment: "Falta registrar un cobro",
  unknown: "No sé qué pasó",
};

/** 17B: what was said of the difference, or the note written at the close. */
export const dayNote = ({ close }: CashDayDto): string | null => {
  const explanation = close?.explanation ?? null;
  if (explanation === null) return close?.note || null;
  return explanation.reason === "other"
    ? explanation.detail
    : reasons[explanation.reason];
};

/** 17B: the server says when a difference still waits for its answer. */
export const isUnexplained = (day: CashDayDto): boolean =>
  dayNote(day) === null && day.close?.unexplained === true;

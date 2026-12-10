export type AttendanceMarks = {
  saved: boolean;
  attended: number;
  arrived: number;
};

// Staff usability scenario 6 (owner, 2026-12-05): a review is open exactly
// while the saved attendance has someone the front desk never marked «Llegó»
// for. Once they agree the review is withdrawn (soft-deleted), answered or
// not, because the pay then follows the marks alone.
export const reviewChange = (
  marks: AttendanceMarks,
  live: { answered: boolean } | null,
): 'open' | 'close' | 'keep' => {
  const disagree = marks.saved && marks.attended > 0 && marks.arrived === 0;
  if (disagree) return live === null ? 'open' : 'keep';
  return live === null ? 'keep' : 'close';
};

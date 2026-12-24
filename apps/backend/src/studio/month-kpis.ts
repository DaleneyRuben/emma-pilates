// STU-003 counts for one America/La_Paz month. Percents round half away
// from zero, but occupancy keeps 0 and 100 for none and all. Averages stay in
// tenths (times 10) so the page formats the decimal and this function never
// leaves integers. New means this month's
// fact has plan days and the client has no earlier fact with plan days.
// Renewal is booking's one «renovó» (owner decision 5): the share of the
// real Plans that ended in the month and were renewed, as the Coordinator's
// bonus counts it. Without those counts it falls back to the client facts.

export type SessionFactInput = {
  capacity: number;
  bookingsAtWindowClose: number;
  attended: number;
  noShows: number;
};

export type ClientMonthInput = {
  clientId: string;
  month: string;
  planDays: number;
  renewed: boolean;
};

export type MonthKpiCounts = {
  sessionsHeld: number;
  occupancyPercent: number;
  averageStudentsTimes10: number;
  averageAttendanceTimes10: number;
  noShowPercent: number;
  activeClients: number;
  newClients: number;
  renewedClients: number;
  /** How many plans ended in the month, which renewalPercent divides by. */
  renewalBase: number;
  renewalPercent: number;
  // Finding 107: classes cancelled for low demand (minimum not met or no
  // booking); never part of the held classes or the occupancy.
  minimumCancellations: number;
};

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);

const percent = (numerator: number, denominator: number) =>
  denominator === 0 ? 0 : Math.round((100 * numerator) / denominator);

// All or none of the places only when it is so: 199 of 200 is 99 % and 1 of
// 300 is 1 %, since 100 and 0 are read as «todos» and «ninguno».
const occupancy = (bookings: number, capacity: number) => {
  const rounded = percent(bookings, capacity);
  if (rounded === 0 && bookings > 0 && capacity > 0) return 1;
  return rounded === 100 && bookings < capacity ? 99 : rounded;
};

const times10 = (numerator: number, denominator: number) =>
  denominator === 0 ? 0 : Math.round((10 * numerator) / denominator);

export const monthKpis = (input: {
  sessions: readonly SessionFactInput[];
  clientMonths: readonly ClientMonthInput[];
  earlierActiveClientIds: readonly string[];
  planRenewals?: { ending: number; renewed: number };
  minimumCancellations?: number;
}): MonthKpiCounts => {
  const sessionsHeld = input.sessions.length;
  const bookings = sum(
    input.sessions.map((session) => session.bookingsAtWindowClose),
  );
  const capacity = sum(input.sessions.map((session) => session.capacity));
  const attended = sum(input.sessions.map((session) => session.attended));
  const noShows = sum(input.sessions.map((session) => session.noShows));
  const active = input.clientMonths.filter((row) => row.planDays > 0);
  const earlier = new Set(input.earlierActiveClientIds);
  const renewedClients =
    input.planRenewals?.renewed ?? active.filter((row) => row.renewed).length;
  const renewalBase = input.planRenewals?.ending ?? active.length;

  return {
    sessionsHeld,
    occupancyPercent: occupancy(bookings, capacity),
    averageStudentsTimes10: times10(bookings, sessionsHeld),
    averageAttendanceTimes10: times10(attended, sessionsHeld),
    noShowPercent: percent(noShows, bookings),
    activeClients: active.length,
    newClients: active.filter((row) => !earlier.has(row.clientId)).length,
    renewedClients,
    renewalBase,
    renewalPercent: percent(renewedClients, renewalBase),
    minimumCancellations: input.minimumCancellations ?? 0,
  };
};

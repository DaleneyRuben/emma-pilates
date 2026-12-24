import type { MonthKpiCounts } from './month-kpis';
import { monthName } from './narrate-month';

// 9F (owner, 2026-12-24): the answers use the words of the month's cards, and
// still understand the ones they replaced. They tell aggregates only and never
// repeat the question, so a name asked about cannot come back.
export type QuestionAnswer = {
  answer: string;
  refused: boolean;
};

type MonthFacts = Pick<
  MonthKpiCounts,
  'occupancyPercent' | 'activeClients' | 'minimumCancellations' | 'sessionsHeld'
>;

const refusal =
  'Solo puedo responder sobre el mes. Pregunta por los lugares, las clientas con plan o las clases canceladas.';

const normalize = (value: string) =>
  value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const outOf = (places: number, booked: number) =>
  `de cada ${places} lugares, ${booked} ${booked === 1 ? 'se reservó' : 'se reservaron'}.`;

const placesAnswer = (
  month: string,
  { sessionsHeld, occupancyPercent }: MonthFacts,
): string => {
  if (sessionsHeld === 0) return `No se dieron clases en ${month}.`;
  if (occupancyPercent === 0) {
    return `En ${month} no se reservó ningún lugar.`;
  }
  if (occupancyPercent >= 95) {
    const all = occupancyPercent >= 100 ? 'todos' : 'casi todos';
    return `En ${month}, ${all} los lugares se reservaron.`;
  }
  // Under 5 % would round to none out of ten.
  return occupancyPercent < 5
    ? `En ${month}, ${outOf(100, occupancyPercent)}`
    : `En ${month}, ${outOf(10, Math.round(occupancyPercent / 10))}`;
};

const clientsAnswer = (month: string, count: number): string => {
  if (count === 0) return `En ${month}, ninguna clienta tuvo plan.`;
  return count === 1
    ? `En ${month}, 1 clienta tuvo plan.`
    : `En ${month}, ${count} clientas tuvieron plan.`;
};

const cancelledAnswer = (month: string, count: number): string => {
  if (count === 0) {
    return `En ${month} no se canceló ninguna clase por pocas reservas.`;
  }
  const cancelled =
    count === 1 ? 'se canceló 1 clase' : `se cancelaron ${count} clases`;
  return `En ${month} ${cancelled} porque hubo pocas reservas.`;
};

// Finding 107 (e): «cancel» covers cancelada, cancelaciones, canceló. A
// Client's own cancellations are not this indicator, but «pocas reservas» is
// how the page says why a class was cancelled.
const asksCancelledClasses = (question: string) => {
  const rest = question.replace('pocas reservas', '');
  return (
    rest.includes('cancel') &&
    !rest.includes('reserva') &&
    !rest.includes('clienta')
  );
};

export const answerMonthQuestion = (input: {
  question: string;
  month: string;
  kpis: MonthFacts;
}): QuestionAnswer => {
  const question = normalize(input.question);
  const asks = (...words: string[]) =>
    words.some((word) => question.includes(word));
  const month = monthName(input.month);
  const { kpis } = input;

  if (asks('lugares', 'ocupacion')) {
    return { refused: false, answer: placesAnswer(month, kpis) };
  }
  if (asks('clientas con plan', 'clientas tuvieron plan', 'clientas activas')) {
    return {
      refused: false,
      answer: clientsAnswer(month, kpis.activeClients),
    };
  }
  if (asksCancelledClasses(question)) {
    return {
      refused: false,
      answer: cancelledAnswer(month, kpis.minimumCancellations),
    };
  }
  return { refused: true, answer: refusal };
};

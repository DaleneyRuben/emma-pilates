import { answerMonthQuestion } from './answer-month-question';

const facts = {
  sessionsHeld: 84,
  occupancyPercent: 72,
  activeClients: 41,
  minimumCancellations: 10,
};
const ask = (
  question: string,
  overrides: Partial<typeof facts> = {},
  month = '2026-11',
) => answerMonthQuestion({ question, month, kpis: { ...facts, ...overrides } });
const answered = (answer: string) => ({ refused: false, answer });

// 9F (owner, 2026-12-24): the words of the month's cards.
describe('a question about the month', () => {
  it.each(['¿Cuántos lugares se reservaron?', '¿Cuál es la ocupación?'])(
    'tells the places booked out of ten: %s',
    (question) => {
      expect(ask(question)).toEqual(
        answered('En noviembre, de cada 10 lugares, 7 se reservaron.'),
      );
    },
  );

  it.each([
    [0, 'En noviembre no se reservó ningún lugar.'],
    [1, 'En noviembre, de cada 100 lugares, 1 se reservó.'],
    [4, 'En noviembre, de cada 100 lugares, 4 se reservaron.'],
    [5, 'En noviembre, de cada 10 lugares, 1 se reservó.'],
    [65, 'En noviembre, de cada 10 lugares, 7 se reservaron.'],
    [94, 'En noviembre, de cada 10 lugares, 9 se reservaron.'],
    [95, 'En noviembre, casi todos los lugares se reservaron.'],
    [99, 'En noviembre, casi todos los lugares se reservaron.'],
    [100, 'En noviembre, todos los lugares se reservaron.'],
  ])('says %i %% of the places in words', (occupancyPercent, answer) => {
    expect(ask('lugares', { occupancyPercent }).answer).toBe(answer);
  });

  it('says there were no classes instead of empty places', () => {
    expect(
      ask('lugares', { sessionsHeld: 0, occupancyPercent: 0 }, '2026-08'),
    ).toEqual(answered('No se dieron clases en agosto.'));
  });

  it.each([
    '¿Cuántas clientas con plan hay?',
    '¿Cuántas clientas tuvieron plan?',
    '¿Cuántas clientas activas hay?',
  ])('counts the clients with a plan: %s', (question) => {
    expect(ask(question)).toEqual(
      answered('En noviembre, 41 clientas tuvieron plan.'),
    );
  });

  it('counts one client with a plan and none in their own words', () => {
    const clients = (activeClients: number) =>
      ask('clientas con plan', { activeClients }).answer;

    expect(clients(1)).toBe('En noviembre, 1 clienta tuvo plan.');
    expect(clients(0)).toBe('En noviembre, ninguna clienta tuvo plan.');
  });

  // Walkthrough finding 107 (e), in the words of the card beside it.
  it.each([
    '¿Cuántas clases se cancelaron?',
    '¿Por qué hubo tantas clases canceladas?',
    '¿Cuántas se cancelaron por pocas reservas?',
  ])('tells the classes cancelled for few bookings: %s', (question) => {
    expect(ask(question)).toEqual(
      answered(
        'En noviembre se cancelaron 10 clases porque hubo pocas reservas.',
      ),
    );
  });

  it('tells one cancelled class and none in their own words', () => {
    const cancelled = (minimumCancellations: number) =>
      ask('cancelaciones', { minimumCancellations }).answer;

    expect(cancelled(1)).toBe(
      'En noviembre se canceló 1 clase porque hubo pocas reservas.',
    );
    expect(cancelled(0)).toBe(
      'En noviembre no se canceló ninguna clase por pocas reservas.',
    );
  });

  it.each([
    '¿Cuántas clientas cancelaron sus reservas?',
    '¿Cómo le fue a Ana Mendoza?',
  ])('says what it can answer, and repeats nothing asked: %s', (question) => {
    expect(ask(question)).toEqual({
      refused: true,
      answer:
        'Solo puedo responder sobre el mes. Pregunta por los lugares, las clientas con plan o las clases canceladas.',
    });
  });
});

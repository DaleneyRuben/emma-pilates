export type TakeTurn = <Result>(work: () => Promise<Result>) => Promise<Result>;

// Lets only `atOnce` works of a kind that would collide run inside this
// process, in the order they came, before they ask for a database
// connection: those who wait hold none, so the rest of the API keeps
// answering. A turn is a courtesy, never a gate: whoever has waited
// `patienceMilliseconds` goes ahead anyway, and what keeps the data right is
// the transaction each one runs.
export const createTurns = (options: {
  atOnce: number;
  patienceMilliseconds: number;
}): TakeTurn => {
  let running = 0;
  const waiting: (() => void)[] = [];

  const waitForTurn = () =>
    new Promise<void>((resolve) => {
      const start = () => {
        clearTimeout(impatience);
        resolve();
      };
      const impatience = setTimeout(() => {
        waiting.splice(waiting.indexOf(start), 1);
        running += 1;
        resolve();
      }, options.patienceMilliseconds);
      waiting.push(start);
    });

  const passTurn = () => {
    const next = running <= options.atOnce ? waiting.shift() : undefined;
    // The turn goes straight to the next in line, so nobody who arrives now
    // slips in before it.
    if (next === undefined) running -= 1;
    else next();
  };

  return async (work) => {
    if (running >= options.atOnce) await waitForTurn();
    else running += 1;
    try {
      return await work();
    } finally {
      passTurn();
    }
  };
};

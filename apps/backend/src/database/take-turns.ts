export type TakeTurn = <Result>(work: () => Promise<Result>) => Promise<Result>;

// Lets only `atOnce` works of a kind that would collide run inside this
// process, in the order they came, before they ask for a database
// connection: those who wait hold none, so the rest of the API keeps
// answering. A turn is a courtesy, never a gate: when no turn has passed for
// `patienceMilliseconds`, a stuck work is not waited for and the next in line
// goes ahead, one each time, so a long line never rushes in together. What
// keeps the data right is the transaction each one runs.
export const createTurns = (options: {
  atOnce: number;
  patienceMilliseconds: number;
}): TakeTurn => {
  let running = 0;
  let impatience: NodeJS.Timeout | undefined;
  const waiting: (() => void)[] = [];

  const letNextStart = () => {
    waiting.shift()?.();
    watchLine();
  };

  const watchLine = () => {
    clearTimeout(impatience);
    if (waiting.length === 0) return;
    impatience = setTimeout(() => {
      running += 1;
      letNextStart();
    }, options.patienceMilliseconds);
  };

  const waitForTurn = () =>
    new Promise<void>((resolve) => {
      waiting.push(resolve);
      if (waiting.length === 1) watchLine();
    });

  const passTurn = () => {
    // The turn goes straight to the next in line, so nobody who arrives now
    // slips in before it.
    if (running <= options.atOnce && waiting.length > 0) letNextStart();
    else running -= 1;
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

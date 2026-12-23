import { createTurns } from './take-turns';

const deferred = () => {
  let resolve = () => {};
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
};

const settle = () => new Promise((resolve) => setImmediate(resolve));

describe('createTurns', () => {
  it('runs one work at a time, in the order they came', async () => {
    const takeTurn = createTurns({ atOnce: 1, patienceMilliseconds: 10_000 });
    const first = deferred();
    const started: string[] = [];

    const one = takeTurn(async () => {
      started.push('one');
      await first.promise;
      return 1;
    });
    const two = takeTurn(() => {
      started.push('two');
      return Promise.resolve(2);
    });
    await settle();
    expect(started).toEqual(['one']);

    first.resolve();
    await expect(Promise.all([one, two])).resolves.toEqual([1, 2]);
    expect(started).toEqual(['one', 'two']);
  });

  it('lets as many run together as it is told', async () => {
    const takeTurn = createTurns({ atOnce: 2, patienceMilliseconds: 10_000 });
    const works = [deferred(), deferred(), deferred()];
    const started: number[] = [];
    const runs = works.map((work, index) =>
      takeTurn(() => {
        started.push(index);
        return work.promise;
      }),
    );
    await settle();
    expect(started).toEqual([0, 1]);

    works[1].resolve();
    await settle();
    expect(started).toEqual([0, 1, 2]);

    works[0].resolve();
    works[2].resolve();
    await Promise.all(runs);
  });

  it('passes the turn on when a work fails', async () => {
    const takeTurn = createTurns({ atOnce: 1, patienceMilliseconds: 10_000 });

    const failed = takeTurn(() => Promise.reject(new Error('no place')));
    const next = takeTurn(() => Promise.resolve('sold'));

    await expect(failed).rejects.toThrow('no place');
    await expect(next).resolves.toBe('sold');
  });

  // Review: 80 buyers at once. Whoever went ahead together after waiting took
  // every connection and the last ones failed.
  it('lets the impatient go ahead one by one', async () => {
    const takeTurn = createTurns({ atOnce: 1, patienceMilliseconds: 40 });
    const stuck = deferred();
    const works = [deferred(), deferred()];
    const started: number[] = [];
    const first = takeTurn(() => stuck.promise);
    const runs = works.map((work, index) =>
      takeTurn(() => {
        started.push(index);
        return work.promise;
      }),
    );

    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(started).toEqual([0]);

    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(started).toEqual([0, 1]);
    works.forEach((work) => work.resolve());
    stuck.resolve();
    await Promise.all([first, ...runs]);
  });

  it('goes ahead after waiting long enough, so a stuck work blocks nobody', async () => {
    const takeTurn = createTurns({ atOnce: 1, patienceMilliseconds: 20 });
    const stuck = deferred();
    const first = takeTurn(() => stuck.promise);

    await expect(takeTurn(() => Promise.resolve('sold'))).resolves.toBe('sold');

    stuck.resolve();
    await first;
  });
});

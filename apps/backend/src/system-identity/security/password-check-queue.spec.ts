import {
  createPasswordCheckQueue,
  PasswordChecksBusyError,
} from './password-check-queue';

type Check = { name: string; finish(): void };

describe('password check queue', () => {
  const longestWaitMilliseconds = 15_000;
  let running: Check[];
  let started: string[];

  beforeEach(() => {
    jest.useFakeTimers();
    running = [];
    started = [];
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const check = (name: string) => (): Promise<string> => {
    started.push(name);
    return new Promise((resolve) => {
      running.push({
        name,
        finish: () => {
          running = running.filter((entry) => entry.name !== name);
          resolve(name);
        },
      });
    });
  };
  const settle = (): Promise<void> => jest.advanceTimersByTimeAsync(0);
  const finishNext = async (): Promise<void> => {
    await settle();
    running[0]?.finish();
    await settle();
  };
  const queue = (slots = 1) =>
    createPasswordCheckQueue({ slots, longestWaitMilliseconds });

  it('runs no more checks at once than its slots', async () => {
    const { run } = queue(2);
    const all = ['a', 'b', 'c', 'd'].map((name) => run(name, check(name)));

    await settle();
    expect(started).toEqual(['a', 'b']);
    await finishNext();
    expect(started).toEqual(['a', 'b', 'c']);
    expect(running).toHaveLength(2);
    await finishNext();
    await finishNext();
    await finishNext();

    await expect(Promise.all(all)).resolves.toEqual(['a', 'b', 'c', 'd']);
  });

  it('lets addresses take turns, so a busy one delays another by one check', async () => {
    const { run } = queue();
    for (const name of ['x1', 'x2', 'x3', 'x4']) void run('x', check(name));
    void run('y', check('y1'));

    for (let turn = 0; turn < 5; turn += 1) await finishNext();

    expect(started).toEqual(['x1', 'x2', 'y1', 'x3', 'x4']);
  });

  it('turns away a check that waited too long, without ever running it', async () => {
    const { run } = queue();
    const first = run('a', check('a'));
    const late = run('b', check('b'));
    const refused = expect(late).rejects.toMatchObject({
      constructor: PasswordChecksBusyError,
      retryAfterSeconds: 5,
    });

    await jest.advanceTimersByTimeAsync(longestWaitMilliseconds);
    await refused;
    await finishNext();

    await expect(first).resolves.toBe('a');
    expect(started).toEqual(['a']);
  });

  it('never turns away a check that already started', async () => {
    const { run } = queue();
    const first = run('a', check('a'));
    const second = run('b', check('b'));
    await finishNext();

    await jest.advanceTimersByTimeAsync(longestWaitMilliseconds * 2);
    await finishNext();

    await expect(Promise.all([first, second])).resolves.toEqual(['a', 'b']);
  });

  it('lets work outside a request wait for as long as it takes', async () => {
    const { run } = queue();
    void run('a', check('a'));
    const job = run(null, check('job'));

    await jest.advanceTimersByTimeAsync(longestWaitMilliseconds * 2);
    await finishNext();
    await finishNext();

    await expect(job).resolves.toBe('job');
  });

  it('frees the slot when a check fails', async () => {
    const { run } = queue();
    const failed = run('a', () => Promise.reject(new Error('argon2 failed')));
    const next = run('b', check('b'));

    await expect(failed).rejects.toThrow('argon2 failed');
    await finishNext();

    await expect(next).resolves.toBe('b');
  });
});

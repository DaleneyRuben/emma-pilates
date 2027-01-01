import * as argon2 from 'argon2';
import {
  argon2PasswordHasher,
  dummyPasswordHash,
} from './argon2-password-hasher';
import { createNetworkAddressMiddleware } from './request-source';

jest.mock('argon2', () => ({
  argon2id: 2,
  hash: jest.fn(),
  verify: jest.fn(),
}));

const fromAddress = <T>(ip: string, work: () => T): T => {
  let result: T | undefined;
  createNetworkAddressMiddleware({
    trustedProxyHops: 0,
    proxyProofSecret: null,
  })({ headers: {}, ip } as never, {} as never, () => {
    result = work();
  });
  return result as T;
};

describe('Argon2 work in progress', () => {
  const finishers: (() => void)[] = [];
  const started: string[] = [];

  beforeEach(() => {
    finishers.length = 0;
    started.length = 0;
    const pending =
      (value: unknown) =>
      (...parameters: unknown[]): Promise<never> => {
        started.push(parameters.find((p) => typeof p === 'string') as string);
        return new Promise((resolve) => {
          finishers.push(() => resolve(value as never));
        });
      };
    jest.mocked(argon2.hash).mockImplementation(pending('hashed'));
    jest.mocked(argon2.verify).mockImplementation(pending(true));
  });

  const settle = (): Promise<void> =>
    new Promise((resolve) => setImmediate(resolve));
  const finishAll = async (): Promise<void> => {
    await settle();
    for (let done = 0; done < finishers.length; done += 1) {
      finishers[done]();
      await settle();
    }
  };

  // Each one takes 64 MB, and the API runs in 512 MB.
  it('hashes or verifies one password at a time, whoever asks', async () => {
    const work = [
      argon2PasswordHasher.verify('stored hash', 'password'),
      argon2PasswordHasher.verify(dummyPasswordHash, 'password'),
      argon2PasswordHasher.hash('new password'),
    ];

    await settle();
    expect(started).toEqual(['stored hash']);
    await finishAll();

    await expect(Promise.all(work)).resolves.toEqual([true, true, 'hashed']);
    expect(started).toEqual(['stored hash', dummyPasswordHash, 'new password']);
  });

  it('takes turns by the network address of the request', async () => {
    const work = [
      ...['a1', 'a2', 'a3'].map((password) =>
        fromAddress('203.0.113.7', () => argon2PasswordHasher.hash(password)),
      ),
      fromAddress('198.51.100.4', () => argon2PasswordHasher.hash('b1')),
    ];
    await finishAll();
    await Promise.all(work);

    expect(started).toEqual(['a1', 'a2', 'b1', 'a3']);
  });
});

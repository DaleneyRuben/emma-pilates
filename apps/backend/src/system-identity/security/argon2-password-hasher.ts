import { argon2id, hash, verify } from 'argon2';
import { createPasswordCheckQueue } from './password-check-queue';
import { currentNetworkAddress } from './request-source';

// ADR-0120: each hash or check takes 64 MB, so every use in this process
// waits in one line. Two at once would not finish sooner on a part of a CPU.
const queue = createPasswordCheckQueue({
  slots: 1,
  longestWaitMilliseconds: 15_000,
});

export const dummyPasswordHash =
  '$argon2id$v=19$m=65536,p=4,t=3$BwcHBwcHBwcHBwcHBwcHBw$fM3qFg+kwh0qPITChC5AHTtoIRzHtN02Hj9puxGooWk';

export const hashPassword = (password: string): Promise<string> =>
  queue.run(currentNetworkAddress(), () => hash(password, { type: argon2id }));

export const verifyPassword = (
  passwordHash: string,
  password: string,
): Promise<boolean> =>
  queue.run(currentNetworkAddress(), () => verify(passwordHash, password));

export const argon2PasswordHasher = {
  hash: hashPassword,
  verify: verifyPassword,
} as const;

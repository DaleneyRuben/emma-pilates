import { warmPoolOptions } from './warm-pool';

describe('warm pool options', () => {
  it('never closes idle connections, so a job does not pay a fresh TLS handshake', () => {
    expect(warmPoolOptions.idleTimeoutMillis).toBe(0);
  });

  it('keeps idle sockets alive and lets short-lived processes exit', () => {
    expect(warmPoolOptions).toMatchObject({
      keepAlive: true,
      allowExitOnIdle: true,
    });
  });

  it('probes idle sockets after 30 s instead of the 2 h operating system default', () => {
    expect(warmPoolOptions.keepAliveInitialDelayMillis).toBe(30_000);
  });
});

import type { PoolConfig } from 'pg';

// node-pg closes a client after 10 s idle by default, so a job that runs once
// a minute opened a fresh TLS connection every time and ran out of time to
// start its transaction on a slow database (P2028). The pool size stays the
// ADR-0027 budget; only its connections stay open. The keepalive probe finds
// a socket a NAT dropped silently within a minute rather than after the 2 h
// operating system default. allowExitOnIdle lets a short-lived script exit
// while connections sit idle.
export const warmPoolOptions = {
  idleTimeoutMillis: 0,
  keepAlive: true,
  keepAliveInitialDelayMillis: 30_000,
  allowExitOnIdle: true,
} as const satisfies PoolConfig;

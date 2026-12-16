// Prisma waits 2 s by default to start an interactive transaction, and taking
// a pool connection counts against that wait. On the small production
// database that was too short (P2028), so transactions wait up to 10 s to
// start and may run as long once started. A call that passes its own option
// overrides only that option.
export const prismaTransactionOptions = {
  maxWait: 10_000,
  timeout: 10_000,
} as const;

import { HttpException, HttpStatus } from '@nestjs/common';

/** A 429 Problem whose `Retry-After` the Problem Details filter sets. */
export class RetryLaterException extends HttpException {
  constructor(
    readonly retryAfterSeconds: number,
    problem: { code: string; detail: string },
  ) {
    super(problem, HttpStatus.TOO_MANY_REQUESTS);
  }
}

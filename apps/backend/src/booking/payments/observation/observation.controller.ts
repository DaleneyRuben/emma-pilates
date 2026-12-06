import {
  Body,
  Controller,
  Header,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProperty,
} from '@nestjs/swagger';
import { z } from 'zod';
import { authenticatedPrincipalResolver } from '../../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../../system-identity/authentication/bearer-principal';
import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { run } from '../../administration/administration-http';
import { runPaymentCommand } from '../payments.controller';
import { parseUuid } from '../../booking.dto';
import type { ObservedPayment } from './observe-payment';
import type { SubmittedRegularization } from './prisma-regularization';
import {
  ObservationError,
  observationReasonMaxLength,
} from './observation-errors';

export const observationOperations = Symbol('observationOperations');

export type ObservationOperations = {
  observe: (
    command: { paymentId: string; reason: string },
    principal: AuthenticatedPrincipal,
  ) => Promise<ObservedPayment>;
  submitRegularization: (
    command: { paymentId: string; imageAssetId: string },
    principal: AuthenticatedPrincipal,
  ) => Promise<SubmittedRegularization>;
  decideRegularization: (
    command:
      | { paymentId: string; decision: 'approved' }
      | { paymentId: string; decision: 'rejected'; reason: string },
    principal: AuthenticatedPrincipal,
  ) => Promise<void>;
};

export class ObservePaymentDto {
  @ApiProperty({
    description:
      'Why the money did not arrive. The Client reads it as written. Required, at most 300 characters.',
  })
  reason!: string;
}

export class ObservedPaymentDto {
  @ApiProperty({ format: 'uuid' })
  paymentId!: string;

  @ApiProperty({ format: 'uuid' })
  observationId!: string;

  @ApiProperty()
  reason!: string;

  @ApiProperty({ format: 'date-time' })
  observedAt!: string;
}

const reasonBody = z
  .object({ reason: z.string().max(observationReasonMaxLength) })
  .strict();

export const paymentIdOrFail = (paymentId: string): string => {
  const id = parseUuid(paymentId);
  if (id === null) {
    throw new HttpException(
      { code: 'invalid_request', detail: 'Invalid Payment identifier' },
      400,
    );
  }
  return id;
};

export const reasonOrFail = (body: unknown): string => {
  const parsed = reasonBody.safeParse(body);
  if (!parsed.success) {
    throw new HttpException(
      { code: 'observation_reason_required', detail: 'A reason is required' },
      400,
    );
  }
  return parsed.data.reason;
};

export const answer = async <Result>(
  work: () => Promise<Result>,
): Promise<Result> => {
  try {
    return await run(() => runPaymentCommand(work));
  } catch (error) {
    if (error instanceof ObservationError) {
      throw new HttpException(
        { code: error.code, detail: error.message },
        error.status,
      );
    }
    throw error;
  }
};

// Booking ADR-0015: «Observar pago» on a confirmed Plan transfer whose money
// did not reach the bank (board S1, S2).
@Controller({ path: 'administrator/payments', version: '1' })
@ApiBearerAuth()
export class AdministratorObservationController {
  constructor(
    @Inject(observationOperations)
    private readonly operations: ObservationOperations,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Post(':paymentId/observe')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'observePayment' })
  @ApiParam({ name: 'paymentId', format: 'uuid' })
  @ApiBody({ type: ObservePaymentDto })
  @ApiOkResponse({ type: ObservedPaymentDto })
  @Header('Cache-Control', 'no-store')
  async observe(
    @Param('paymentId') paymentId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<ObservedPaymentDto> {
    const id = paymentIdOrFail(paymentId);
    const reason = reasonOrFail(body);
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    const observed = await answer(() =>
      this.operations.observe({ paymentId: id, reason }, principal),
    );
    return { ...observed, observedAt: observed.observedAt.toISOString() };
  }

  // The Client's new receipt for an observed Payment (board S4).
  @Post(':paymentId/regularization/approve')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'approvePaymentRegularization' })
  @ApiParam({ name: 'paymentId', format: 'uuid' })
  @Header('Cache-Control', 'no-store')
  async approve(
    @Param('paymentId') paymentId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = paymentIdOrFail(paymentId);
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    await answer(() =>
      this.operations.decideRegularization(
        { paymentId: id, decision: 'approved' },
        principal,
      ),
    );
  }

  @Post(':paymentId/regularization/reject')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'rejectPaymentRegularization' })
  @ApiParam({ name: 'paymentId', format: 'uuid' })
  @ApiBody({ type: ObservePaymentDto })
  @Header('Cache-Control', 'no-store')
  async reject(
    @Param('paymentId') paymentId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<void> {
    const id = paymentIdOrFail(paymentId);
    const reason = reasonOrFail(body);
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    await answer(() =>
      this.operations.decideRegularization(
        { paymentId: id, decision: 'rejected', reason },
        principal,
      ),
    );
  }
}

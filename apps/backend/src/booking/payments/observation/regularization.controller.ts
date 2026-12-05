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
import {
  answer,
  observationOperations,
  paymentIdOrFail,
  type ObservationOperations,
} from './observation.controller';

export class RegularizePaymentDto {
  @ApiProperty({ format: 'uuid', description: 'The new transfer receipt.' })
  imageAssetId!: string;
}

export class PaymentRegularizationDto {
  @ApiProperty({ format: 'uuid' })
  paymentId!: string;

  @ApiProperty({ format: 'uuid' })
  regularizationId!: string;

  @ApiProperty({ enum: ['pending'] })
  state!: 'pending';

  @ApiProperty({ format: 'date-time' })
  submittedAt!: string;
}

const body = z.object({ imageAssetId: z.string().uuid() }).strict();

// Booking ADR-0015: «Regularizar mi pago», the same amount and QR, a new
// receipt for the observed Payment (board C-regulariza-tu-pago).
@Controller({ path: 'payments', version: '1' })
@ApiBearerAuth()
export class ClientRegularizationController {
  constructor(
    @Inject(observationOperations)
    private readonly operations: ObservationOperations,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Post(':paymentId/regularization')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'regularizePayment' })
  @ApiParam({ name: 'paymentId', format: 'uuid' })
  @ApiBody({ type: RegularizePaymentDto })
  @ApiOkResponse({ type: PaymentRegularizationDto })
  @Header('Cache-Control', 'no-store')
  async regularize(
    @Param('paymentId') paymentId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() payload: unknown,
  ): Promise<PaymentRegularizationDto> {
    const id = paymentIdOrFail(paymentId);
    const parsed = body.safeParse(payload);
    if (!parsed.success) {
      throw new HttpException(
        { code: 'invalid_request', detail: 'Invalid receipt request' },
        400,
      );
    }
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    const submitted = await answer(() =>
      this.operations.submitRegularization(
        { paymentId: id, imageAssetId: parsed.data.imageAssetId },
        principal,
      ),
    );
    return { ...submitted, submittedAt: submitted.submittedAt.toISOString() };
  }
}

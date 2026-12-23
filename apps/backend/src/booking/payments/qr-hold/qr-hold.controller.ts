import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../../system-identity/authentication/bearer-principal';
import { parseUuid } from '../../booking.dto';
import { runPaymentCommand } from '../payments.controller';
import type { QrHolds } from './qr-hold';
import { parseShowQr, QrQuoteDto, ShowQrDto } from './qr-hold.dto';

export const qrHolds = Symbol('qrHolds');

const requireClientId = (value: string): string => {
  const parsed = parseUuid(value);
  if (parsed === null) {
    throw new BadRequestException({
      code: 'invalid_request',
      detail: 'Invalid Client identifier',
    });
  }
  return parsed;
};

@Controller({ path: 'assistant/clients/:clientId/qr-hold', version: '1' })
@ApiBearerAuth()
export class QrHoldController {
  constructor(
    @Inject(qrHolds) private readonly holds: QrHolds,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'holdQrPrice' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiBody({ type: ShowQrDto })
  @ApiOkResponse({ type: QrQuoteDto })
  @Header('Cache-Control', 'no-store')
  async show(
    @Param('clientId') clientId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<QrQuoteDto> {
    const id = requireClientId(clientId);
    const parsed = parseShowQr(body);
    if (parsed === null) {
      throw new BadRequestException({
        code: 'invalid_request',
        detail: 'The QR needs a Plan and a Branch',
      });
    }
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    const quote = await runPaymentCommand(() =>
      this.holds.show({ clientId: id, ...parsed }, principal),
    );
    return {
      amountDueCentavos: quote.amountDueCentavos,
      heldUntil: quote.heldUntil?.toISOString() ?? null,
    };
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'releaseQrPrice' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiNoContentResponse()
  async release(
    @Param('clientId') clientId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requireClientId(clientId);
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    await runPaymentCommand(() =>
      this.holds.release({ clientId: id }, principal),
    );
  }
}

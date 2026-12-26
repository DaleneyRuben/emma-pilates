import {
  Controller,
  Delete,
  Get,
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
import { requireId, run } from '../../administration/administration-http';
import { runPaymentCommand } from '../payments.controller';
import type { UnfinishedPurchases } from './prisma-unfinished-purchases';
import {
  OpenPurchaseDto,
  UnfinishedPurchaseListDto,
} from './unfinished-purchases.dto';

export const unfinishedPurchases = Symbol('unfinishedPurchases');

const requirePurchaseId = (value: string): string =>
  requireId(value, 'Invalid Purchase Intent identifier');

// «Compras sin terminar» in «Para contactar», for the Administrator and the
// Coordinator. Personal data, so nothing is cached (ADR-0063).
@Controller({ path: 'administrator/unfinished-purchases', version: '1' })
@ApiBearerAuth()
export class UnfinishedPurchasesController {
  constructor(
    @Inject(unfinishedPurchases)
    private readonly purchases: UnfinishedPurchases,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Get()
  @ApiOperation({ operationId: 'listUnfinishedPurchases' })
  @ApiOkResponse({ type: UnfinishedPurchaseListDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<UnfinishedPurchaseListDto> {
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    return run(() => this.purchases.list(principal));
  }

  @Post(':purchaseIntentId/contacted')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'markUnfinishedPurchaseContacted' })
  @ApiParam({ name: 'purchaseIntentId', format: 'uuid' })
  @ApiNoContentResponse()
  @Header('Cache-Control', 'no-store')
  async markContacted(
    @Param('purchaseIntentId') purchaseIntentId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requirePurchaseId(purchaseIntentId);
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    await runPaymentCommand(() =>
      run(() => this.purchases.markContacted(id, principal)),
    );
  }

  @Delete(':purchaseIntentId/contacted')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'undoUnfinishedPurchaseContacted' })
  @ApiParam({ name: 'purchaseIntentId', format: 'uuid' })
  @ApiNoContentResponse()
  @Header('Cache-Control', 'no-store')
  async undoContacted(
    @Param('purchaseIntentId') purchaseIntentId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requirePurchaseId(purchaseIntentId);
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    await runPaymentCommand(() =>
      run(() => this.purchases.undoContacted(id, principal)),
    );
  }

  @Post(':purchaseIntentId/close')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'closeUnfinishedPurchase' })
  @ApiParam({ name: 'purchaseIntentId', format: 'uuid' })
  @ApiNoContentResponse()
  @Header('Cache-Control', 'no-store')
  async close(
    @Param('purchaseIntentId') purchaseIntentId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requirePurchaseId(purchaseIntentId);
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    await runPaymentCommand(() =>
      run(() => this.purchases.close(id, principal)),
    );
  }
}

// The same purchase at the desk, where it stops reception from charging.
@Controller({ path: 'assistant', version: '1' })
@ApiBearerAuth()
export class DeskOpenPurchaseController {
  constructor(
    @Inject(unfinishedPurchases)
    private readonly purchases: UnfinishedPurchases,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Get('clients/:clientId/open-purchase')
  @ApiOperation({ operationId: 'getClientOpenPurchase' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiOkResponse({ type: OpenPurchaseDto })
  @Header('Cache-Control', 'no-store')
  async find(
    @Param('clientId') clientId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<OpenPurchaseDto> {
    const id = requireId(clientId, 'Invalid Client identifier');
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    return {
      purchase: await run(() => this.purchases.findOpenOf(id, principal)),
    };
  }

  @Post('purchase-intents/:purchaseIntentId/close')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'closeClientOpenPurchase' })
  @ApiParam({ name: 'purchaseIntentId', format: 'uuid' })
  @ApiNoContentResponse()
  @Header('Cache-Control', 'no-store')
  async close(
    @Param('purchaseIntentId') purchaseIntentId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requirePurchaseId(purchaseIntentId);
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    await runPaymentCommand(() =>
      run(() => this.purchases.close(id, principal)),
    );
  }
}

// «Elegir otro plan»: the Client closes the purchase she left open.
@Controller({ path: 'purchase-intents', version: '1' })
@ApiBearerAuth()
export class ClientOpenPurchaseController {
  constructor(
    @Inject(unfinishedPurchases)
    private readonly purchases: UnfinishedPurchases,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Post(':purchaseIntentId/close')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'closePurchaseIntent' })
  @ApiParam({ name: 'purchaseIntentId', format: 'uuid' })
  @ApiNoContentResponse()
  @Header('Cache-Control', 'no-store')
  async close(
    @Param('purchaseIntentId') purchaseIntentId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requirePurchaseId(purchaseIntentId);
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    await runPaymentCommand(() => this.purchases.closeOwn(id, principal));
  }
}

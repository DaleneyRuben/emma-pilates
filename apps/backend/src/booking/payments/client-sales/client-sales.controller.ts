import {
  Controller,
  Get,
  Header,
  Headers,
  Inject,
  Param,
  type Provider,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProperty,
} from '@nestjs/swagger';
import type { PrismaClient } from '../../../generated/prisma/client';
import { authenticatedPrincipalResolver } from '../../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../../system-identity/authentication/bearer-principal';
import { requireId, run } from '../../administration/administration-http';
import {
  createPrismaClientSales,
  type ClientSales,
} from './prisma-client-sales';

export const clientSales = Symbol('clientSales');

export class ClientSaleDto {
  @ApiProperty({ format: 'uuid' }) paymentId!: string;
  @ApiProperty({ enum: ['plan', 'evaluation'] }) kind!: 'plan' | 'evaluation';
  @ApiProperty({ description: 'The Plan name, or the Evaluation' })
  planName!: string;
  @ApiProperty({ description: 'What she paid, in centavos' })
  amountCentavos!: number;
  @ApiProperty({ enum: ['cash', 'transfer', 'credit_only'] })
  method!: 'cash' | 'transfer' | 'credit_only';
  @ApiProperty({ enum: ['pending', 'confirmed', 'voided'] })
  state!: 'pending' | 'confirmed' | 'voided';
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Where cash was collected; null for a transfer',
  })
  branchName!: string | null;
  @ApiProperty({ format: 'date-time' }) soldAt!: Date;
  @ApiProperty({ type: String, nullable: true }) soldByName!: string | null;
  @ApiProperty({
    description: 'The caller recorded it, so she may «Avisar a administración»',
  })
  soldByYou!: boolean;
  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: '«Avisaste a administración el <fecha>», or null',
  })
  mistakeReportedAt!: Date | null;
}

export class ClientSalesDto {
  @ApiProperty({ type: ClientSaleDto, isArray: true })
  items!: ClientSaleDto[];
}

// BG-11 (boards E-C15, C15T): «Ventas» on the Client's file, newest first,
// for the Assistant, the Coordinator, and the Administrator.
@Controller({ path: 'assistant/clients', version: '1' })
@ApiBearerAuth()
export class ClientSalesController {
  constructor(
    @Inject(clientSales) private readonly sales: ClientSales,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Get(':clientId/sales')
  @ApiOperation({ operationId: 'listClientSales' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiOkResponse({ type: ClientSalesDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Param('clientId') clientId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<ClientSalesDto> {
    const id = requireId(clientId, 'Invalid Client identifier');
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    return run(() => this.sales.list(id, principal));
  }
}

// Wired here so booking.module.ts gains two lines.
export const clientSalesWiring = {
  controllers: [ClientSalesController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: clientSales,
      inject: [prismaToken],
      useFactory: (prisma: PrismaClient) => createPrismaClientSales(prisma),
    },
  ],
};

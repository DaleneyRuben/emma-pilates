import { Controller, Get, Header, Headers, Inject } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../system-identity/authentication/bearer-principal';
import { run } from '../administration/administration-http';
import { PlanEndingListDto, toPlanEndingListDto } from './plans-ending.dto';
import type { PlansEnding } from './prisma-plans-ending';

export const plansEnding = Symbol('plansEnding');

// «Por vencer» in «Para contactar», for the Administrator and the
// Coordinator. Personal data, so nothing is cached (ADR-0063).
@Controller({ path: 'administrator/plans-ending', version: '1' })
@ApiBearerAuth()
export class PlansEndingController {
  constructor(
    @Inject(plansEnding) private readonly plans: PlansEnding,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Get()
  @ApiOperation({ operationId: 'listPlansEnding' })
  @ApiOkResponse({ type: PlanEndingListDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<PlanEndingListDto> {
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    return toPlanEndingListDto(await run(() => this.plans.list(principal)));
  }
}

import { Controller, Get, Header, Headers, Inject } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../system-identity/authentication/bearer-principal';
import { run } from '../administration/administration-http';
import { FirstClassListDto } from './first-class.dto';
import type { FirstClass } from './prisma-first-class';

export const firstClass = Symbol('firstClass');

// «Primera clase» in «Para contactar», for the Administrator and the
// Coordinator. Personal data, so nothing is cached (ADR-0063).
@Controller({ path: 'administrator/first-class', version: '1' })
@ApiBearerAuth()
export class FirstClassController {
  constructor(
    @Inject(firstClass) private readonly people: FirstClass,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Get()
  @ApiOperation({ operationId: 'listFirstClass' })
  @ApiOkResponse({ type: FirstClassListDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<FirstClassListDto> {
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    const list = await run(() => this.people.list(principal));
    return { ...list, totalItems: list.missed.length + list.came.length };
  }
}

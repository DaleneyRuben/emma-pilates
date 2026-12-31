import {
  applyDecorators,
  type CallHandler,
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
  Logger,
  type NestInterceptor,
  SetMetadata,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiHeader, ApiTooManyRequestsResponse } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { catchError, type Observable } from 'rxjs';
import {
  adminClientCookieName,
  readCookie,
} from '../admin-web/admin-web-cookies';
import { PasswordChecksBusyError } from '../security/password-check-queue';
import {
  parseClientIdentifier,
  type RequestSource,
  requestNetworkAddress,
} from '../security/request-source';
import { tooManyRequests } from '../security/too-many-requests';
import { EmailSourceThrottledError } from './admit-email-request';
import type { EmailBudgetGroup } from './email-source-budget-policy';

export const emailSourceAdmission = Symbol('emailSourceAdmission');

type EmailSourceAdmission = (
  command: RequestSource & { group: EmailBudgetGroup },
) => Promise<() => Promise<void>>;

const budgetGroup = 'emailSourceBudgetGroup';
const givesBack = new WeakMap<Request, () => Promise<void>>();

// The mobile installation sends its identifier as a header; the admin web
// carries the one its Login minted in a first-party cookie (ADR-0029).
const requestClientIdentifier = (request: Request): string | null =>
  parseClientIdentifier(request.headers['x-client-identifier']) ??
  readCookie(request.headers.cookie, adminClientCookieName);

@Injectable()
export class EmailSourceBudgetGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(emailSourceAdmission) private readonly admit: EmailSourceAdmission,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const group = this.reflector.get<EmailBudgetGroup>(
      budgetGroup,
      context.getHandler(),
    );
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();

    try {
      const giveBack = await this.admit({
        group,
        clientIdentifier: requestClientIdentifier(request),
        networkAddress: requestNetworkAddress(request),
      });
      givesBack.set(request, giveBack);
    } catch (error) {
      if (!(error instanceof EmailSourceThrottledError)) {
        throw error;
      }
      throw tooManyRequests(
        http.getResponse<Response>(),
        error.retryAfterSeconds,
        {
          code: 'authentication_email_throttled',
          detail:
            'Too many requests from this device or network. Try again later',
        },
      );
    }

    return true;
  }
}

// ADR-0120: a sign-up turned away before its password was hashed did nothing
// and sent nothing. Counting it would use up the budget that everyone on the
// studio's Wi-Fi shares.
@Injectable()
class GiveBackUnstartedInterceptor implements NestInterceptor {
  private readonly logger = new Logger(GiveBackUnstartedInterceptor.name);

  intercept(
    context: ExecutionContext,
    next: CallHandler<unknown>,
  ): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();

    return next.handle().pipe(
      catchError(async (error: unknown) => {
        if (error instanceof PasswordChecksBusyError) {
          // Worst case, one place in the budget is not returned.
          await givesBack
            .get(request)?.()
            .catch((failure: unknown) => {
              this.logger.warn({ err: failure }, 'Email budget not given back');
            });
        }
        throw error;
      }),
    );
  }
}

/**
 * BE-012: the request counts against its client and network budgets before
 * the handler runs; a full budget answers 429 and the handler never runs.
 */
export const EmailSourceBudget = (group: EmailBudgetGroup) =>
  applyDecorators(
    SetMetadata(budgetGroup, group),
    UseGuards(EmailSourceBudgetGuard),
    UseInterceptors(GiveBackUnstartedInterceptor),
    ApiHeader({
      name: 'x-client-identifier',
      required: false,
      description: 'Random first-party app installation identifier',
    }),
    ApiTooManyRequestsResponse({
      description:
        'Too many requests from this device or network (authentication_email_throttled)',
      headers: {
        'Retry-After': {
          description: 'Seconds until the source may try again',
          schema: { type: 'integer' },
        },
      },
    }),
  );

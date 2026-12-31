import type { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../../config/environment';
import type { PrismaClient } from '../../generated/prisma/client';
import { authenticationDigest } from '../security/authentication-digest';
import {
  createClientEmailBounces,
  type ClientEmailBounces,
} from './bounced-client-email';
import {
  ClientEmailBounceController,
  clientEmailBounces,
} from './client-email-bounce.controller';
import { createProviderSuppressionList } from './resend-suppression-list';
import { createPrismaEmailSuppressions } from './prisma-email-suppressions';
import {
  ResendWebhookController,
  resendWebhookRuntime,
  type ResendWebhookRuntime,
} from './resend-webhook.controller';

// ADR-0094's webhook, wired here so system-identity.module.ts stays under the
// file-size limit (the email-change wiring pattern).
export const emailSuppressionWiring = {
  controllers: [ResendWebhookController, ClientEmailBounceController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: resendWebhookRuntime,
      inject: [prismaToken, ConfigService],
      useFactory: (
        prisma: PrismaClient,
        config: ConfigService<Environment, true>,
      ): ResendWebhookRuntime => ({
        secret: config.get('RESEND_WEBHOOK_SECRET', { infer: true }),
        record: createPrismaEmailSuppressions(
          prisma,
          authenticationDigest(config),
        ).record,
        now: () => new Date(),
      }),
    },
    {
      provide: clientEmailBounces,
      inject: [prismaToken, ConfigService],
      useFactory: (
        prisma: PrismaClient,
        config: ConfigService<Environment, true>,
      ): ClientEmailBounces =>
        createClientEmailBounces({
          prisma,
          digestEmail: authenticationDigest(config),
          providerList: createProviderSuppressionList(
            {
              NODE_ENV: config.get('NODE_ENV', { infer: true }),
              RESEND_SUPPRESSIONS_API_KEY: config.get(
                'RESEND_SUPPRESSIONS_API_KEY',
                { infer: true },
              ),
            },
            fetch,
          ),
          now: () => new Date(),
        }),
    },
  ],
};

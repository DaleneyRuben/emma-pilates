import type { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../../config/environment';
import type { PrismaClient } from '../../generated/prisma/client';
import { authenticationDigest } from '../security/authentication-digest';
import { AuthenticationLinkCipher } from '../security/authentication-link-cipher';
import { pendingRegistrationStatusReader } from './client-registration.controller';
import { readPendingRegistrationStatus } from './prisma-pending-registration-status';

export const pendingRegistrationStatusProvider = (
  prismaToken: symbol,
): Provider => ({
  provide: pendingRegistrationStatusReader,
  inject: [prismaToken, ConfigService, AuthenticationLinkCipher],
  useFactory:
    (
      prisma: PrismaClient,
      config: ConfigService<Environment, true>,
      linkCipher: AuthenticationLinkCipher,
    ) =>
    (registrationContinuation: string) =>
      readPendingRegistrationStatus(prisma, {
        registrationContinuation,
        now: new Date(),
        digestEmail: authenticationDigest(config),
        openDecoy: (secret) => linkCipher.openDecoy(secret),
      }),
});

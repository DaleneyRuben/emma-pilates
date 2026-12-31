import type { PrismaClient } from '../../generated/prisma/client';
import { EmailSuppressionReason } from '../../generated/prisma/enums';
import { toPrismaBytes } from '../../database/prisma-bytes';

/**
 * Walkthrough n.º 2: Resend reported a hard bounce for this address (the
 * webhook keeps it as a suppression, ADR-0094) and nobody has resolved it,
 * so a link sent there never arrives. A complaint is not a bounce.
 */
export const emailBouncedAt = async (
  prisma: Pick<PrismaClient, 'emailSuppression'>,
  digestEmail: (email: string) => Uint8Array,
  email: string,
): Promise<Date | null> => {
  const bounce = await prisma.emailSuppression.findFirst({
    where: {
      emailDigest: toPrismaBytes(digestEmail(email.trim().toLowerCase())),
      reason: EmailSuppressionReason.HARD_BOUNCE,
      resolvedAt: null,
    },
    select: { providerOccurredAt: true },
  });
  return bounce?.providerOccurredAt ?? null;
};

export const isEmailBounced = async (
  ...input: Parameters<typeof emailBouncedAt>
): Promise<boolean> => (await emailBouncedAt(...input)) !== null;

import { EmailProviderUnavailableError } from './bounced-client-email';

const suppressionsUrl = 'https://api.resend.com/suppressions';
const deadlineMilliseconds = 10_000;

export type ProviderSuppressionList = {
  /** Resolves only once the provider would send to the address again. */
  remove(email: string): Promise<void>;
};

/**
 * ADR-0094: Resend refuses an address that bounced on its own, whatever this
 * application keeps, so it has to leave that list too. Removing one that is
 * not there is a success.
 */
export const createResendSuppressionList = (options: {
  fetch: typeof fetch;
  apiKey: string;
}): ProviderSuppressionList => ({
  remove: async (email) => {
    const response = await options
      .fetch(`${suppressionsUrl}/${encodeURIComponent(email)}`, {
        method: 'DELETE',
        signal: AbortSignal.timeout(deadlineMilliseconds),
        headers: { authorization: `Bearer ${options.apiKey}` },
      })
      .catch(() => null);
    if (response === null || (!response.ok && response.status !== 404)) {
      throw new EmailProviderUnavailableError();
    }
  },
});

/**
 * Without its key, production cannot take the address off that list, so it
 * says so instead of allowing an email that would never leave. Local email is
 * captured, never sent, so there is no list to leave.
 */
export const createProviderSuppressionList = (
  settings: { NODE_ENV: string; RESEND_SUPPRESSIONS_API_KEY: string | null },
  fetch: typeof globalThis.fetch,
): ProviderSuppressionList =>
  settings.RESEND_SUPPRESSIONS_API_KEY !== null
    ? createResendSuppressionList({
        fetch,
        apiKey: settings.RESEND_SUPPRESSIONS_API_KEY,
      })
    : {
        remove: () =>
          settings.NODE_ENV === 'production'
            ? Promise.reject(new EmailProviderUnavailableError())
            : Promise.resolve(),
      };

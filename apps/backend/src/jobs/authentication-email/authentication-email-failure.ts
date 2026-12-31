export type AuthenticationEmailFailureCategory =
  | 'network'
  | 'timeout'
  | 'rate_limit'
  | 'provider_server'
  // Our own database did not answer while the email was prepared (V11-11).
  | 'database'
  | 'invalid_input'
  | 'recipient_rejected'
  | 'missing_configuration'
  | 'provider_authentication'
  | 'permanent'
  | 'unexpected';

export type AuthenticationEmailFailure = {
  category: AuthenticationEmailFailureCategory;
  retryable: boolean;
};

const retryableCategories = new Set<AuthenticationEmailFailureCategory>([
  'network',
  'timeout',
  'rate_limit',
  'provider_server',
  'database',
]);

export class AuthenticationEmailDeliveryError extends Error {
  constructor(
    readonly category: Exclude<
      AuthenticationEmailFailureCategory,
      'unexpected'
    >,
    options?: ErrorOptions,
  ) {
    super('Authentication email delivery failed', options);
    this.name = 'AuthenticationEmailDeliveryError';
  }
}

export const classifyAuthenticationEmailFailure = (
  error: unknown,
): AuthenticationEmailFailure => {
  const category =
    error instanceof AuthenticationEmailDeliveryError
      ? error.category
      : 'unexpected';

  return {
    category,
    retryable: retryableCategories.has(category),
  };
};

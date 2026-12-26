import type { StartOptions } from "./identity-provider";

/**
 * Follow-up 340 (decision 2): a new password set from a reset link signs
 * her in, and like any password sign-in it may offer Face ID first.
 */
export const signInAfterPasswordReset =
  (start: (credential: string, options?: StartOptions) => Promise<void>) =>
  (credential: string): Promise<void> =>
    start(credential, { offerBiometrics: true });

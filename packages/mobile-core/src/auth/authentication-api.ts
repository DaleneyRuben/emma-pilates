import {
  activateAccount as activateAccountRequest,
  cancelPendingClientRegistration,
  completeEmailChange as completeEmailChangeRequest,
  completePasswordRecovery as completePasswordRecoveryRequest,
  correctPendingClientEmail,
  inspectAuthenticationLink,
  lookUpReferralCode as lookUpReferralCodeRequest,
  readPendingClientRegistrationStatus,
  registerClient,
  requestPasswordRecovery as requestPasswordRecoveryRequest,
  resendPendingClientVerification,
  verifyClientEmail as verifyClientEmailRequest,
  type CompleteAccountActivationDto,
  type CompletePasswordRecoveryDto,
  type CorrectPendingClientEmailDto,
  type StartClientRegistrationDto,
} from "@pilates/api-contracts";

import { createApiFetcher } from "../api/fetcher";

// Failures keep the stable Problem Details code and any server wait
// (Retry-After), so screens word them without reading human text.
export class AuthenticationApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null,
    readonly retryAfterSeconds: number,
  ) {
    super(message);
  }
}

/** The server wait of a device or network limit (429), or null for any other failure. */
export function serverWaitSeconds(error: unknown): number | null {
  return error instanceof AuthenticationApiError && error.status === 429
    ? error.retryAfterSeconds
    : null;
}

/** The server read the link and refused it: a malformed one, never one it could not check. */
export function linkRefused(error: unknown): boolean {
  return error instanceof AuthenticationApiError && [400, 404, 410, 422].includes(error.status);
}

/** No answer, or a server failure: what was asked for may be done all the same. */
export function mayHaveBeenDone(error: unknown): boolean {
  return !(error instanceof AuthenticationApiError) || error.status >= 500;
}

type ApiResponse = { data: unknown; headers: Headers; status: number };

function failure(label: string, response: ApiResponse): AuthenticationApiError {
  const body = response.data;
  const code =
    typeof body === "object" &&
    body !== null &&
    typeof (body as { code?: unknown }).code === "string"
      ? (body as { code: string }).code
      : null;
  const retryAfter = Number(response.headers.get("Retry-After") ?? "0");

  return new AuthenticationApiError(
    `${label} failed with ${response.status}`,
    response.status,
    code,
    Number.isFinite(retryAfter) ? Math.max(0, Math.floor(retryAfter)) : 0,
  );
}

/** How long a link verification may wait for the server (walkthrough n.º 3). */
export const verificationTimeoutMilliseconds = 15_000;

/** Checks a link: a stalled network would otherwise leave its waiting screen up for ever. */
async function answeredInTime<Answer>(request: (init: RequestInit) => Promise<Answer>) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), verificationTimeoutMilliseconds);
  try {
    return await request({ signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

type AuthenticationApiOptions = {
  baseUrl: string;
  /** The installation identifier Login sends, for the device email budget. */
  clientIdentifier?: () => Promise<string>;
  fetch?: typeof globalThis.fetch;
};

export function createAuthenticationApi({
  baseUrl,
  clientIdentifier,
  fetch,
}: AuthenticationApiOptions) {
  const fetcher = createApiFetcher({
    baseUrl,
    fetch,
    getCredential: async () => null,
  });
  // Requests that may send an email count against a per-device budget;
  // without the identifier they would count against the network alone.
  const identified = async (): Promise<RequestInit | undefined> =>
    clientIdentifier === undefined
      ? undefined
      : { headers: { "x-client-identifier": await clientIdentifier() } };

  return {
    async activateAccount(values: CompleteAccountActivationDto) {
      const response = await activateAccountRequest(values, undefined, fetcher);

      if (response.status !== 200) {
        throw failure("Account activation", response);
      }

      return response.data;
    },
    async cancelRegistration(registrationContinuation: string) {
      const response = await cancelPendingClientRegistration(
        { registrationContinuation },
        undefined,
        fetcher,
      );

      if (response.status !== 204) {
        throw failure("Registration cancellation", response);
      }
    },
    async completeEmailChange(token: string) {
      const response = await answeredInTime((init) =>
        completeEmailChangeRequest({ token }, init, fetcher),
      );

      if (response.status !== 200) {
        throw failure("Email change completion", response);
      }

      return response.data;
    },
    async completePasswordRecovery(values: CompletePasswordRecoveryDto) {
      const response = await completePasswordRecoveryRequest(values, undefined, fetcher);

      if (response.status !== 201) {
        throw failure("Password recovery", response);
      }

      return response.data;
    },
    async correctRegistrationEmail(values: CorrectPendingClientEmailDto) {
      const response = await correctPendingClientEmail(values, await identified(), fetcher);

      if (response.status !== 202) {
        throw failure("Email correction", response);
      }

      return response.data;
    },
    async inspectLink(token: string) {
      const response = await answeredInTime((init) =>
        inspectAuthenticationLink({ token }, init, fetcher),
      );

      if (response.status !== 200) {
        throw failure("Link inspection", response);
      }

      return response.data;
    },
    /** Whose code it is before registering (walkthrough n.º 18). */
    async lookUpReferralCode(code: string) {
      const response = await lookUpReferralCodeRequest({ code }, undefined, fetcher);

      if (response.status !== 200) {
        throw failure("Referral code lookup", response);
      }

      return response.data;
    },
    /** Whether the pending registration's email was confirmed (n.º 4). */
    async readRegistrationStatus(registrationContinuation: string) {
      const response = await readPendingClientRegistrationStatus(
        { registrationContinuation },
        undefined,
        fetcher,
      );

      if (response.status !== 200) {
        throw failure("Registration status", response);
      }

      return response.data.status;
    },
    async register(values: StartClientRegistrationDto) {
      const response = await registerClient(values, await identified(), fetcher);

      if (response.status !== 202) {
        throw failure("Client registration", response);
      }

      return response.data;
    },
    async requestPasswordRecovery(email: string) {
      const response = await requestPasswordRecoveryRequest({ email }, await identified(), fetcher);

      if (response.status !== 202) {
        throw failure("Password recovery request", response);
      }

      return response.data;
    },
    async resendRegistrationVerification(registrationContinuation: string) {
      const response = await resendPendingClientVerification(
        { registrationContinuation },
        await identified(),
        fetcher,
      );

      if (response.status !== 202) {
        throw failure("Verification resend", response);
      }

      return response.data;
    },
    async verifyClientEmail(verificationToken: string) {
      const response = await answeredInTime((init) =>
        verifyClientEmailRequest({ verificationToken }, init, fetcher),
      );

      if (response.status !== 200) {
        throw failure("Email verification", response);
      }

      return response.data;
    },
  };
}

export type AuthenticationApi = ReturnType<typeof createAuthenticationApi>;

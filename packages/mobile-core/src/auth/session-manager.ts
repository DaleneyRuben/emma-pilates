import type { CurrentAuthenticationPrincipalDto } from "@pilates/api-contracts";

import { failedToConnect } from "../api/connection-error";
import { reportRecoveredError } from "../monitoring/error-reporting";
import type { BiometricKeyApi } from "./biometric-key-api";
import { type BiometricKeychainStore, createBiometricKeychain } from "./biometric-keychain";

export type AppRole =
  "client" | "trainer" | "assistant" | "administrator" | "nutritionist" | "coordinator";

/** FUT-001: the Administrator is seeing the Staff app as this Staff Member. */
export type MobileImpersonation = NonNullable<CurrentAuthenticationPrincipalDto["impersonation"]>;

export type MobileSession = {
  accountId: string;
  role: AppRole;
  impersonation?: MobileImpersonation;
};

type CredentialStore = BiometricKeychainStore & {
  clear: () => Promise<void>;
  declineBiometricOffer?: () => Promise<void>;
  rememberBiometricSupport?: () => Promise<void>;
  wasBiometricSupportSeen?: () => Promise<boolean>;
  isBiometricRefusedBySystem?: () => Promise<boolean>;
  load: () => Promise<string | null>;
  save: (credential: string) => Promise<void>;
  isBiometricOfferPending?: () => Promise<boolean>;
  setBiometricOfferPending?: (pending: boolean) => Promise<void>;
  wasBiometricOfferDeclined?: () => Promise<boolean>;
};

type SessionManagerOptions = {
  acceptedIdentityKind?: "client" | "staff";
  /** ADR-0112's endpoints; absent where biometrics are never offered. */
  biometricKeys?: BiometricKeyApi;
  clearAccountCache: (accountId: string) => Promise<void>;
  credentialStore: CredentialStore;
  installationIdentifier?: () => Promise<string>;
  /** Ends this phone's push association with the Account, before sign-out. */
  releaseDevice?: () => Promise<void>;
  resolveCurrent: (credential: string) => Promise<CurrentAuthenticationPrincipalDto | null>;
  /** How long a launch waits for the saved session's answer (audit row 35). */
  restoreTimeoutMs?: number;
  revokeCurrent: (credential: string) => Promise<void>;
};

/**
 * Audit rows 35–36: the saved session could not be checked at launch, because
 * the server did not answer in time, failed, or could not be reached. The session is
 * not lost: the app says so with «Reintentar» instead of showing Login.
 */
export class SessionUnreachableError extends Error {
  constructor(cause?: unknown) {
    super("session_unreachable");
    this.name = "SessionUnreachableError";
    this.cause = cause;
  }
}

const defaultRestoreTimeoutMs = 15_000;

/**
 * «cancelled» stays on «Hola de nuevo»; «failed» says to try again; «invalid»
 * means the key is gone and the password form follows. `keyLost` marks a
 * phone from before ADR-0112 that signed in but could not keep a key.
 */
export type BiometricUnlockResult =
  | { keyLost?: true; session: MobileSession; status: "signed-in" }
  | { status: "cancelled" | "failed" | "invalid" };

export type SessionManager = {
  canUseBiometrics: () => boolean;
  declineBiometricOffer: () => Promise<void>;
  /** Turns the key off on the server, best effort, and forgets it here. */
  disableBiometrics: () => Promise<void>;
  /** Asks the server for a key and keeps it behind the prompt. */
  enableBiometrics: () => Promise<boolean>;
  /** The credential API requests carry: the active one, else the stored plain copy. */
  getCredential: () => Promise<string | null>;
  isBiometricsEnabled: () => Promise<boolean>;
  wasBiometricOfferDeclined: () => Promise<boolean>;
  /** Offered on this phone and not answered yet, such as when she closed the app first. */
  isBiometricOfferPending?: () => Promise<boolean>;
  setBiometricOfferPending?: (pending: boolean) => Promise<void>;
  /** Forgets a session the server already revoked, such as a closed Account's. */
  endLocally: (session: MobileSession) => Promise<void>;
  /** Resolves the current session again, such as after an Impersonation starts or ends. */
  refresh: () => Promise<MobileSession | null>;
  hasBiometricSession: () => Promise<boolean>;
  /** The server already revoked the key, such as after a password change. */
  forgetBiometricsLocally?: () => Promise<void>;
  /** Notes that this phone can use biometrics, for when iOS later refuses them. */
  rememberBiometricSupport?: () => Promise<void>;
  /** Biometrics worked, were offered, or keep a key on this phone before. */
  wasBiometricSupportSeen?: () => Promise<boolean>;
  /** iOS refuses Face ID to the app although the phone has it (Settings). */
  isBiometricRefusedBySystem?: () => Promise<boolean>;
  /** Ends the session; the biometric key stays for the next launch. */
  logout: (session: MobileSession) => Promise<void>;
  /** Runs `listener` when the server ended the session while the app was open (audit 5-07). */
  onSessionEnded?: (listener: () => void) => () => void;
  /** A request was answered 401: asks the server whether the session still stands. */
  reportUnauthorized?: () => Promise<void>;
  restore: () => Promise<MobileSession | null>;
  start: (credential: string) => Promise<MobileSession | null>;
  unlockWithBiometrics: () => Promise<BiometricUnlockResult>;
};

const releaseTimeoutMs = 5_000;

async function withinRelease(step: Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    step,
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, releaseTimeoutMs);
    }),
  ]);
  clearTimeout(timer);
}

function toMobileSession(principal: CurrentAuthenticationPrincipalDto): MobileSession {
  return {
    accountId: principal.accountId,
    role: principal.identity.kind === "client" ? "client" : principal.identity.role,
    ...(principal.impersonation === undefined ? {} : { impersonation: principal.impersonation }),
  };
}

export function createSessionManager(options: SessionManagerOptions): SessionManager {
  const {
    acceptedIdentityKind,
    biometricKeys,
    clearAccountCache,
    credentialStore,
    installationIdentifier,
    releaseDevice,
    resolveCurrent,
    restoreTimeoutMs = defaultRestoreTimeoutMs,
    revokeCurrent,
  } = options;
  const keychain = createBiometricKeychain({
    api: biometricKeys,
    installationIdentifier,
    store: credentialStore,
  });
  let activeCredential: string | null = null;
  let activeAccountId: string | null = null;
  let checking: Promise<void> | null = null;
  const endedListeners = new Set<() => void>();

  async function resolveCredential(
    credential: string,
    isAbandoned = () => false,
  ): Promise<MobileSession | null> {
    const principal = await resolveCurrent(credential);
    // Too late: somebody may have signed in meanwhile, and that session stands.
    if (isAbandoned()) return null;

    if (principal === null) {
      activeCredential = null;
      await credentialStore.clear();
      return null;
    }

    if (acceptedIdentityKind !== undefined && principal.identity.kind !== acceptedIdentityKind) {
      activeCredential = null;
      await revokeCurrent(credential);
      await credentialStore.clear();
      return null;
    }

    activeCredential = credential;
    activeAccountId = principal.accountId;
    return toMobileSession(principal);
  }

  async function resolveInTime(credential: string): Promise<MobileSession | null> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let abandoned = false;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        abandoned = true;
        reject(new SessionUnreachableError());
      }, restoreTimeoutMs);
    });
    try {
      return await Promise.race([resolveCredential(credential, () => abandoned), timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  async function endIfRevoked(): Promise<void> {
    const credential = activeCredential;
    if (credential === null) return;
    let principal: CurrentAuthenticationPrincipalDto | null;
    try {
      principal = await resolveCurrent(credential);
    } catch {
      // No answer says nothing about the session.
      return;
    }
    // Signed out, or somebody signed in again, while the server answered.
    if (principal !== null || activeCredential !== credential) return;

    activeCredential = null;
    // The biometric key stays, as on sign-out: the server refuses it if it is gone too.
    const cleared = await Promise.allSettled([
      credentialStore.clear(),
      activeAccountId === null ? undefined : clearAccountCache(activeAccountId),
    ]);
    // Somebody signed in while the phone cleared: that session stands.
    if (activeCredential !== null) return;
    endedListeners.forEach((listener) => listener());
    cleared.forEach((step) => {
      if (step.status === "rejected") reportRecoveredError(step.reason);
    });
  }

  // Best effort: the server ends an idle session on its own anyway.
  async function endQuietly(credential: string): Promise<void> {
    try {
      await revokeCurrent(credential);
    } catch (error) {
      reportRecoveredError(error);
    }
  }

  async function unlockWithBiometrics(): Promise<BiometricUnlockResult> {
    const unlocked = await keychain.unlock();
    if (unlocked.status === "invalid") {
      // The password form follows: without this, reopening the app would find
      // no key and enter the session saved behind it.
      const saved = await credentialStore.load();
      await credentialStore.clear();
      if (saved !== null) void endQuietly(saved);
    }
    if (unlocked.status !== "credential") {
      return unlocked;
    }

    let session: MobileSession | null;
    try {
      session = await resolveInTime(unlocked.credential);
    } catch {
      return { status: "failed" };
    }

    if (session === null) {
      await (unlocked.legacy ? keychain.forgetLegacy() : keychain.forget());
      return { status: "invalid" };
    }

    const previous = await credentialStore.load();
    await credentialStore.save(unlocked.credential);
    if (previous !== null && previous !== unlocked.credential) {
      // Before the app registers this phone for pushes: a sign-out that lands
      // after it would turn the phone off. Bounded, so she is never held.
      await withinRelease(endQuietly(previous));
    }
    if (!unlocked.legacy) {
      return { session, status: "signed-in" };
    }

    // A phone from before ADR-0112 moves to a key; the person just passed the prompt.
    await keychain.forgetLegacy();
    return (await keychain.protect(unlocked.credential, { confirm: false }))
      ? { session, status: "signed-in" }
      : { keyLost: true, session, status: "signed-in" };
  }

  return {
    canUseBiometrics: () => credentialStore.canUseBiometrics?.() ?? false,
    async declineBiometricOffer(): Promise<void> {
      await credentialStore.declineBiometricOffer?.();
    },
    async disableBiometrics(): Promise<void> {
      await keychain.turnOff();
      // «Usar otra cuenta» on the lock: the session saved behind it ends too.
      if (activeCredential === null) {
        const saved = await credentialStore.load();
        if (saved !== null) await endQuietly(saved);
        await credentialStore.clear();
      }
    },
    async enableBiometrics(): Promise<boolean> {
      return activeCredential === null
        ? false
        : keychain.protect(activeCredential, { confirm: true });
    },
    forgetBiometricsLocally: () => keychain.forget(),
    getCredential: async () => activeCredential ?? credentialStore.load(),
    hasBiometricSession: () => keychain.isEnabled(),
    isBiometricsEnabled: () => keychain.isEnabled(),
    isBiometricOfferPending: async () =>
      (await credentialStore.isBiometricOfferPending?.()) ?? false,
    async setBiometricOfferPending(pending: boolean): Promise<void> {
      await credentialStore.setBiometricOfferPending?.(pending);
    },
    wasBiometricOfferDeclined: async () =>
      (await credentialStore.wasBiometricOfferDeclined?.()) ?? false,
    async rememberBiometricSupport(): Promise<void> {
      await credentialStore.rememberBiometricSupport?.();
    },
    wasBiometricSupportSeen: async () =>
      (await credentialStore.wasBiometricSupportSeen?.()) ?? false,
    isBiometricRefusedBySystem: async () =>
      (await credentialStore.isBiometricRefusedBySystem?.()) ?? false,
    onSessionEnded(listener: () => void): () => void {
      endedListeners.add(listener);
      return () => {
        endedListeners.delete(listener);
      };
    },
    reportUnauthorized(): Promise<void> {
      // A screen's reads fail together: one question answers them all.
      checking ??= endIfRevoked()
        .catch(reportRecoveredError)
        .finally(() => {
          checking = null;
        });
      return checking;
    },
    async restore(): Promise<MobileSession | null> {
      // Owner, 2026-11-23: with a key on the phone every launch asks first.
      if ((await credentialStore.hasBiometricKey?.()) === true) {
        return null;
      }

      const credential = await credentialStore.load();

      if (credential === null) {
        return null;
      }

      // A hung or missing server must not hold the launch (row 35) nor look
      // like a sign-out (row 36): it fails as unreachable, the credential kept.
      try {
        return await resolveInTime(credential);
      } catch (error) {
        // No answer, or a server that fails, is unreachable; the rest is a real error.
        throw failedToConnect(error) ? new SessionUnreachableError(error) : error;
      }
    },
    // A password or recovery sign-in follows «Usar otra cuenta», a key the
    // server refused, or a recovery that revoked it: nothing to keep here.
    async start(credential: string): Promise<MobileSession | null> {
      await keychain.forget();
      await credentialStore.save(credential);

      return resolveCredential(credential);
    },
    unlockWithBiometrics,
    async logout(session: MobileSession): Promise<void> {
      const credential = activeCredential ?? (await credentialStore.load());

      if (credential !== null) {
        // Best effort and bounded: the server also releases the device the
        // session used, so a slow network never holds the sign-out.
        if (releaseDevice !== undefined) {
          await withinRelease(releaseDevice().catch(reportRecoveredError));
        }
        await revokeCurrent(credential);
      }

      activeCredential = null;
      await credentialStore.clear();
      await clearAccountCache(session.accountId);
    },
    async refresh(): Promise<MobileSession | null> {
      const credential = activeCredential ?? (await credentialStore.load());

      if (credential === null) {
        return null;
      }

      return resolveCredential(credential);
    },
    async endLocally(session: MobileSession): Promise<void> {
      activeCredential = null;
      await credentialStore.clear();
      await keychain.forget();
      await clearAccountCache(session.accountId);
    },
  };
}

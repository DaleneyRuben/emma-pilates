import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { reportRecoveredError } from "../monitoring/error-reporting";
import {
  type MobileSession,
  type SessionManager,
  SessionUnreachableError,
} from "./session-manager";
import { useBiometricAvailability } from "./use-biometric-availability";

type MobileIdentityState = {
  /**
   * Locked at launch with the saved session still live behind Face ID; false
   * once signing out or another account ended it.
   */
  sessionBehindLock?: boolean;
  session: MobileSession | null;
  /**
   * «unreachable» (audit rows 35–36): the saved session could not be checked
   * at launch; it is kept, and `retryRestore` asks again.
   */
  status: "biometric-locked" | "restoring" | "signed-in" | "signed-out" | "unreachable";
};

export const biometricUnlockFailure = "No pudimos entrar. Revisa tu conexión.";

export type MobileBiometrics = {
  /**
   * The launch opened locked and the prompt has not been shown yet: the
   * Login hero opens it by itself, once (not after signing out in the app).
   */
  autoPrompt: boolean;
  /** The phone can protect the session with Face ID or a fingerprint. */
  available: boolean;
  /** Available, but the system refuses them to the app now: Settings turns them back on. */
  blockedBySystem: boolean;
  /** iOS: the app's own Face ID permission is off. */
  permissionRefused: boolean;
  enabled: boolean;
  /** Set once biometrics were turned on, for the confirming toast. */
  enabledNotice: boolean;
  /** Keeps `enabledNotice` back while a screen covers the app. */
  holdEnabledNotice: (held: boolean) => void;
  /** Offered after a password sign-in and before the app, until answered. */
  offer: boolean;
  /** It was offered since the app opened, answered or not. */
  offeredThisLaunch: boolean;
  disable: () => Promise<void>;
  dismissEnabledNotice: () => void;
  /** «Ahora no»: never offered again on this phone. */
  dismissOffer: () => Promise<void>;
  enable: () => Promise<boolean>;
  /** The scan worked but the server could not be reached. */
  unlockError: string | null;
  /** The password changed: the server already revoked this phone's key. */
  forgetAfterPasswordChange: () => Promise<void>;
  /** «Usar otra cuenta»: forgets biometrics on this phone and shows the form. */
  useAnotherAccount: () => Promise<void>;
};

export type StartOptions = {
  /** A password sign-in, which may offer biometrics next. */
  offerBiometrics?: boolean;
};

type MobileIdentity = MobileIdentityState & {
  biometrics: MobileBiometrics;
  /** Signs out after the server closed the Account and revoked every session. */
  endClosedSession: (notice: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Resolves the current session again (FUT-001: an Impersonation started or ended). */
  refresh: () => Promise<void>;
  /** After «unreachable»: checks the saved session again (audit rows 35–36). */
  retryRestore: () => void;
  /** Shown once on the login screen after a closure; cleared by the next sign-in. */
  signOutNotice: string | null;
  start: (credential: string, options?: StartOptions) => Promise<void>;
  unlockWithBiometrics: () => Promise<void>;
};

/** FUT-001: whoever sees the app as somebody else is never asked in their name. */
const mayOffer = (session: MobileSession | null) =>
  session !== null && session.impersonation === undefined;

const MobileIdentityContext = createContext<MobileIdentity | undefined>(undefined);

type MobileIdentityProviderProps = PropsWithChildren<{
  manager: SessionManager;
}>;

export function MobileIdentityProvider({ children, manager }: MobileIdentityProviderProps) {
  const [identity, setIdentity] = useState<MobileIdentityState>({
    session: null,
    status: "restoring",
  });
  const [signOutNotice, setSignOutNotice] = useState<string | null>(null);
  const [biometricsEnabled, setBiometricsEnabled] = useState(false);
  const [biometricOffer, setBiometricOffer] = useState(false);
  const [offeredThisLaunch, setOfferedThisLaunch] = useState(false);
  if (biometricOffer && !offeredThisLaunch) setOfferedThisLaunch(true);
  const [enabledNotice, setEnabledNotice] = useState(false);
  const [noticeHeld, holdEnabledNotice] = useState(false);
  const [autoPrompt, setAutoPrompt] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const availability = useBiometricAvailability(manager);
  // Bumped by «Reintentar» after an unreachable launch, so the check runs again.
  const [attempt, setAttempt] = useState(0);
  const retryRestore = useCallback(() => {
    setIdentity({ session: null, status: "restoring" });
    setAttempt((current) => current + 1);
  }, []);

  const shouldOfferBiometrics = useCallback(async () => {
    if (!manager.canUseBiometrics()) return false;
    try {
      const [enabled, declined] = await Promise.all([
        manager.isBiometricsEnabled(),
        manager.wasBiometricOfferDeclined(),
      ]);
      return !enabled && !declined;
    } catch (error) {
      // The sign-in itself succeeded; an unreadable keychain only skips the offer.
      reportRecoveredError(error);
      return false;
    }
  }, [manager]);

  // An offer she has not answered yet comes back at the next launch.
  const keepOfferPending = useCallback(
    (pending: boolean) =>
      void manager.setBiometricOfferPending?.(pending).catch(reportRecoveredError),
    [manager],
  );
  const offerStillPending = useCallback(
    async () =>
      ((await manager.isBiometricOfferPending?.().catch(() => false)) ?? false) &&
      (await shouldOfferBiometrics()),
    [manager, shouldOfferBiometrics],
  );

  useEffect(() => {
    let active = true;
    const restore = async () => {
      const [session, hasBiometricSession] = await Promise.all([
        manager.restore(),
        manager.hasBiometricSession(),
      ]);
      return [
        session,
        hasBiometricSession,
        mayOffer(session) && (await offerStillPending()),
      ] as const;
    };

    restore().then(
      ([session, hasBiometricSession, offer]) => {
        if (active) {
          setBiometricOffer(offer);
          setBiometricsEnabled(hasBiometricSession);
          setAutoPrompt(session === null && hasBiometricSession);
          setIdentity({
            session,
            sessionBehindLock: session === null && hasBiometricSession,
            status:
              session === null && hasBiometricSession
                ? "biometric-locked"
                : session === null
                  ? "signed-out"
                  : "signed-in",
          });
        }
      },
      // MOB-069: a keychain the build cannot read (an unsigned Simulator build
      // answered -34018) lands on Login instead of holding the launch screen.
      (error: unknown) => {
        if (active && error instanceof SessionUnreachableError) {
          setIdentity({ session: null, status: "unreachable" });
          return;
        }
        reportRecoveredError(error);
        if (active) {
          setIdentity({ session: null, status: "signed-out" });
        }
      },
    );

    return () => {
      active = false;
    };
  }, [manager, attempt, offerStillPending]);

  // Audit 5-07: the server ended the session while the app was open.
  useEffect(
    () =>
      manager.onSessionEnded?.(() => {
        void manager
          .hasBiometricSession()
          .catch(() => false)
          .then((locked) => {
            setAutoPrompt(false);
            setBiometricsEnabled(locked);
            setBiometricOffer(false);
            setEnabledNotice(false);
            setIdentity({ session: null, status: locked ? "biometric-locked" : "signed-out" });
          });
      }),
    [manager],
  );

  const start = useCallback(
    async (credential: string, options: StartOptions = {}) => {
      const { offerBiometrics = false } = options;
      const session = await manager.start(credential);
      const offer = mayOffer(session) && offerBiometrics && (await shouldOfferBiometrics());

      setSignOutNotice(null);
      setUnlockError(null);
      setBiometricsEnabled(false);
      setBiometricOffer(offer);
      if (offer) keepOfferPending(true);
      setIdentity({
        session,
        status: session === null ? "signed-out" : "signed-in",
      });
    },
    [keepOfferPending, manager, shouldOfferBiometrics],
  );

  const unlockWithBiometrics = useCallback(async () => {
    setAutoPrompt(false);
    setUnlockError(null);
    let result: Awaited<ReturnType<SessionManager["unlockWithBiometrics"]>>;
    try {
      result = await manager.unlockWithBiometrics();
    } catch (error) {
      reportRecoveredError(error);
      result = { status: "failed" };
    }

    if (result.status !== "signed-in") {
      if (result.status === "failed") setUnlockError(biometricUnlockFailure);
      if (result.status === "invalid") {
        setBiometricsEnabled(false);
        setIdentity({ session: null, status: "signed-out" });
      }
      return;
    }

    // A phone from before ADR-0112 that could not keep a key is offered again.
    const reoffer = result.keyLost === true && manager.canUseBiometrics();
    setBiometricsEnabled(result.keyLost !== true);
    setBiometricOffer(reoffer);
    keepOfferPending(reoffer);
    setIdentity({ session: result.session, status: "signed-in" });
  }, [keepOfferPending, manager]);

  const logout = useCallback(async () => {
    if (identity.session === null) {
      return;
    }

    await manager.logout(identity.session);
    // The key stays: the next screen greets with «Hola de nuevo».
    const locked = await manager.hasBiometricSession().catch(() => false);
    setBiometricsEnabled(locked);
    setBiometricOffer(false);
    setEnabledNotice(false);
    setIdentity({ session: null, status: locked ? "biometric-locked" : "signed-out" });
  }, [identity.session, manager]);

  const useAnotherAccount = useCallback(async () => {
    setAutoPrompt(false);
    setUnlockError(null);
    try {
      await manager.disableBiometrics();
    } catch (error) {
      // The form still shows: a key the phone keeps is refused on its next use.
      reportRecoveredError(error);
    }
    setBiometricsEnabled(false);
    setIdentity({ session: null, status: "signed-out" });
  }, [manager]);

  const refresh = useCallback(async () => {
    const session = await manager.refresh();

    setIdentity({
      session,
      status: session === null ? "signed-out" : "signed-in",
    });
  }, [manager]);

  const endClosedSession = useCallback(
    async (notice: string) => {
      if (identity.session !== null) {
        await manager.endLocally(identity.session);
      }
      setBiometricsEnabled(false);
      setBiometricOffer(false);
      setEnabledNotice(false);
      setSignOutNotice(notice);
      setIdentity({ session: null, status: "signed-out" });
    },
    [identity.session, manager],
  );

  const enableBiometrics = useCallback(async () => {
    let enabled = false;
    try {
      enabled = await manager.enableBiometrics();
    } catch (error) {
      reportRecoveredError(error);
    }
    setBiometricOffer(false);
    keepOfferPending(false);
    setBiometricsEnabled(enabled);
    setEnabledNotice(enabled);
    return enabled;
  }, [keepOfferPending, manager]);

  const disableBiometrics = useCallback(async () => {
    await manager.disableBiometrics();
    keepOfferPending(false);
    setBiometricsEnabled(false);
    setEnabledNotice(false);
  }, [keepOfferPending, manager]);

  const dismissOffer = useCallback(async () => {
    setBiometricOffer(false);
    keepOfferPending(false);
    await manager.declineBiometricOffer();
  }, [keepOfferPending, manager]);

  const forgetAfterPasswordChange = useCallback(async () => {
    try {
      await manager.forgetBiometricsLocally?.();
    } catch (error) {
      reportRecoveredError(error);
    }
    setBiometricsEnabled(false);
  }, [manager]);

  const biometrics: MobileBiometrics = {
    autoPrompt,
    forgetAfterPasswordChange,
    available: availability.available,
    blockedBySystem: availability.blockedBySystem,
    permissionRefused: availability.permissionRefused,
    disable: disableBiometrics,
    dismissEnabledNotice: () => setEnabledNotice(false),
    dismissOffer,
    enable: enableBiometrics,
    enabled: biometricsEnabled,
    enabledNotice: enabledNotice && !noticeHeld,
    holdEnabledNotice,
    offer: biometricOffer,
    offeredThisLaunch,
    unlockError,
    useAnotherAccount,
  };

  return (
    <MobileIdentityContext.Provider
      value={{
        ...identity,
        biometrics,
        endClosedSession,
        logout,
        refresh,
        retryRestore,
        signOutNotice,
        start,
        unlockWithBiometrics,
      }}
    >
      {children}
    </MobileIdentityContext.Provider>
  );
}

/** For screens that also render outside the provider, such as in their own specs. */
export function useOptionalMobileIdentity(): MobileIdentity | undefined {
  return useContext(MobileIdentityContext);
}

/** Whether Face ID or the fingerprint was offered in this launch. False outside the provider. */
export function useBiometricsOfferedThisLaunch(): boolean {
  return useContext(MobileIdentityContext)?.biometrics.offeredThisLaunch ?? false;
}

export function useMobileIdentity(): MobileIdentity {
  const identity = useContext(MobileIdentityContext);

  if (identity === undefined) {
    throw new Error("useMobileIdentity requires MobileIdentityProvider");
  }

  return identity;
}

import AsyncStorage from "@react-native-async-storage/async-storage";
import { randomUUID } from "expo-crypto";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { initialWindowMetrics, SafeAreaProvider } from "react-native-safe-area-context";
import { type ComponentType, useCallback, useMemo, useState } from "react";

import { createAuthenticationApi, type AuthenticationApi } from "./auth/authentication-api";
import { createBiometricKeyApi } from "./auth/biometric-key-api";
import { BiometricStep } from "./auth/biometric-step";
import { BiometricsEnabledToast } from "./auth/biometrics-enabled-toast";
import { signInAfterPasswordReset } from "./auth/sign-in-after-reset";
import { MobileIdentityProvider, useMobileIdentity } from "./auth/identity-provider";
import type { BiometricLock, LoginSubmissionResult, LoginValues } from "./auth/login-screen";
import type { EmailRequestLog } from "./auth/email-request-log";
import type { PendingRegistrationStore } from "./auth/pending-registration-store";
import { createSessionApi, type SessionLoginResult } from "./auth/session-api";
import {
  createSessionManager,
  type AppRole,
  type MobileImpersonation,
  type SessionManager,
} from "./auth/session-manager";
import type { LinkSource } from "./ingress/link-ingress";
import { createExpoPushPlatform } from "./notifications/expo-push-platform";
import { useClearBadgeWithoutSession } from "./notifications/no-session-badge";
import { releasePushRegistration } from "./notifications/push-registration";
import type { PushPlatform } from "./notifications/push-platform";
import type { AuthenticationLinkIntent } from "./ingress/verified-link";
import { useForgetLinkWhenSignedIn } from "./ingress/forget-link-when-signed-in";
import { useVerifiedLinkIntent, VerifiedLinkProvider } from "./ingress/verified-link-provider";
import {
  getAllowedLinkHosts,
  getMobileApiBaseUrl,
  getOrCreateInstallationIdentifier,
} from "./config/runtime";
import { createApiFetcher } from "./api/fetcher";
import { failUnansweredReads } from "./api/read-failures";
import { reportUnauthorizedAnswers } from "./api/session-watch";
import { clearPersistedAccountCache } from "./query/persistence";
import { clearMobileQueryCache, MobileQueryProvider } from "./query/provider";
import { fontAssets } from "./ui/fonts";
import { useReleaseLaunchSplash } from "./ui/launch-splash";
import { LoadingState } from "./ui/loading-state";
import { RecoveryCopyProvider } from "./ui/recovery-screen";
import { RenderErrorBoundary } from "./ui/render-error-boundary";
import { Screen } from "./ui/screen";
import { UnreachableScreen } from "./ui/unreachable-screen";

export type MobileRuntime = {
  allowedLinkHosts: readonly string[];
  /** The Account kind whose link prefix this app claims (ADR-0095). */
  linkIdentityKind: "client" | "staff";
  // Where public image URLs answered as API paths resolve (ADR-0077 locally).
  apiBaseUrl?: string;
  apiFetcher?: typeof globalThis.fetch;
  authenticationApi: AuthenticationApi;
  emailRequestLog?: EmailRequestLog;
  /** The stable per-installation id; push registration sends it (NOT-002). */
  installationIdentifier?: () => Promise<string>;
  linkSource?: LinkSource;
  login: (values: LoginValues) => Promise<SessionLoginResult>;
  pendingRegistrationStore?: PendingRegistrationStore;
  /** Absent in tests and wherever push is unavailable. */
  pushPlatform?: PushPlatform;
  sessionManager: SessionManager;
};

export type MobileNavigationProps = {
  accountId?: string;
  authenticationApi: AuthenticationApi;
  authenticationIntent: AuthenticationLinkIntent | null;
  apiBaseUrl?: string;
  apiFetcher?: typeof globalThis.fetch;
  /** FUT-001: set while an Administrator sees the Staff app as a Staff Member. */
  impersonation?: MobileImpersonation;
  installationIdentifier?: () => Promise<string>;
  /** Set while a biometric key waits on this phone (ADR-0112). */
  biometricLock?: BiometricLock;
  /** Forgets a link once the authentication flow used it (walkthrough n.º 17). */
  onAuthenticationIntentHandled?: (intent: AuthenticationLinkIntent) => void;
  onLogin: (values: LoginValues) => Promise<LoginSubmissionResult | void>;
  onRecoveryCredential: (credential: string) => Promise<void>;
  /** The Client app remembers which emails it asked for (V03-24). */
  emailRequestLog?: EmailRequestLog;
  /** The Client app keeps «Revisa tu correo» across launches (MOB-028). */
  pendingRegistrationStore?: PendingRegistrationStore;
  pushPlatform?: PushPlatform;
  /** Resolves the session again after an Impersonation starts or ends (FUT-001). */
  refreshSession?: () => Promise<void>;
  role?: AppRole;
  /** The login screen's one-time notice, such as after closing the Account. */
  signOutNotice?: string | null;
};

// Sign-in stands outside the navigators' own safe area: the app provides one
// so its header band clears the status bar. Jest has no native metrics.
const windowMetrics = initialWindowMetrics ?? {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
};

export function createDefaultMobileRuntime({
  acceptedIdentityKind,
  credentialStore,
  emailRequestLog,
  pendingRegistrationStore,
}: {
  acceptedIdentityKind: "client" | "staff";
  credentialStore: Parameters<typeof createSessionManager>[0]["credentialStore"];
  emailRequestLog?: EmailRequestLog;
  pendingRegistrationStore?: PendingRegistrationStore;
}): MobileRuntime {
  // Forgets what is a day old even while she stays signed in (V03-24).
  void emailRequestLog?.load();
  const apiBaseUrl = getMobileApiBaseUrl(
    { EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL },
    __DEV__,
  );
  const sessionApi = createSessionApi({ baseUrl: apiBaseUrl });
  const installationIdentifier = () => getOrCreateInstallationIdentifier(AsyncStorage, randomUUID);

  async function clearAccountCache(accountId: string): Promise<void> {
    clearMobileQueryCache();
    await clearPersistedAccountCache(accountId);
  }

  const sessionManager = createSessionManager({
    acceptedIdentityKind,
    biometricKeys: createBiometricKeyApi({ baseUrl: apiBaseUrl }),
    clearAccountCache,
    credentialStore,
    installationIdentifier,
    releaseDevice: () =>
      releasePushRegistration({ fetcher: apiFetcher, installationId: installationIdentifier }),
    resolveCurrent: sessionApi.resolveCurrent,
    revokeCurrent: sessionApi.revokeCurrent,
  });
  // The session manager's credential: the active one first, so a biometric
  // unlock is used even before the plain copy is written.
  const apiFetcher = failUnansweredReads(
    reportUnauthorizedAnswers(
      createApiFetcher({
        baseUrl: apiBaseUrl,
        getCredential: sessionManager.getCredential,
      }),
      () => void sessionManager.reportUnauthorized?.(),
    ),
  );

  return {
    allowedLinkHosts: getAllowedLinkHosts(apiBaseUrl),
    linkIdentityKind: acceptedIdentityKind,
    apiBaseUrl,
    apiFetcher,
    authenticationApi: createAuthenticationApi({
      baseUrl: apiBaseUrl,
      clientIdentifier: installationIdentifier,
    }),
    emailRequestLog,
    installationIdentifier,
    async login({ email, password }) {
      const clientIdentifier = await installationIdentifier();

      return sessionApi.login({ clientIdentifier, email, password });
    },
    pendingRegistrationStore,
    pushPlatform: createExpoPushPlatform(),
    sessionManager,
  };
}

function IdentityNavigation({
  Navigation,
  authenticationApi,
  apiBaseUrl,
  apiFetcher,
  emailRequestLog,
  identityKind,
  installationIdentifier,
  login,
  pendingRegistrationStore,
  pushPlatform,
}: {
  Navigation: ComponentType<MobileNavigationProps>;
  authenticationApi: AuthenticationApi;
  apiBaseUrl?: string;
  apiFetcher?: typeof globalThis.fetch;
  emailRequestLog?: EmailRequestLog;
  identityKind: "client" | "staff";
  installationIdentifier?: () => Promise<string>;
  login: MobileRuntime["login"];
  pendingRegistrationStore?: PendingRegistrationStore;
  pushPlatform?: PushPlatform;
}) {
  const identity = useMobileIdentity();
  const { clearIntent, intent } = useVerifiedLinkIntent();
  useForgetLinkWhenSignedIn({
    clearIntent,
    intent,
    signedIn: identity.session !== null && identity.session !== undefined,
  });
  // Until the saved session answers, and while Face ID guards a live one at
  // launch, the badge keeps its count.
  useClearBadgeWithoutSession({
    platform: pushPlatform,
    signedIn:
      identity.status === "restoring" ||
      identity.status === "unreachable" ||
      identity.session !== null ||
      identity.sessionBehindLock === true,
  });
  // The fonts are loaded by now; once the session check has answered, the
  // first screen (Login or the saved session's) is drawn under the splash.
  useReleaseLaunchSplash(identity.status !== "restoring");
  const [retried, setRetried] = useState(false);
  const handleLogin = useCallback(
    async (values: LoginValues) => {
      const result = await login(values);

      if (result.status === "created") {
        await identity.start(result.credential, { offerBiometrics: true });
        return undefined;
      }

      return result;
    },
    [identity, login],
  );

  if (identity.status === "restoring") {
    // The splash is gone after «Reintentar»: say we are connecting meanwhile.
    return retried ? (
      <Screen>
        <LoadingState label="Conectando con el estudio" />
      </Screen>
    ) : null;
  }
  if (identity.status === "unreachable") {
    // Audit rows 35–36: the saved session is kept; say so and ask again.
    return (
      <UnreachableScreen
        onRetry={() => {
          setRetried(true);
          identity.retryRestore();
        }}
      />
    );
  }

  // Before the app, so a link or a tapped push waits for it (follow-up 377).
  if (identity.session !== null && identity.biometrics.offer) return <BiometricStep />;

  return (
    <>
      <Navigation
        accountId={identity.session?.accountId}
        authenticationApi={authenticationApi}
        authenticationIntent={intent}
        apiBaseUrl={apiBaseUrl}
        apiFetcher={apiFetcher}
        emailRequestLog={emailRequestLog}
        impersonation={identity.session?.impersonation}
        installationIdentifier={installationIdentifier}
        biometricLock={
          identity.status === "biometric-locked"
            ? {
                autoPrompt: identity.biometrics.autoPrompt,
                error: identity.biometrics.unlockError,
                onUnlock: identity.unlockWithBiometrics,
                onUseAnotherAccount: identity.biometrics.useAnotherAccount,
              }
            : undefined
        }
        onAuthenticationIntentHandled={clearIntent}
        onLogin={handleLogin}
        onRecoveryCredential={signInAfterPasswordReset(identity.start)}
        pendingRegistrationStore={pendingRegistrationStore}
        pushPlatform={pushPlatform}
        refreshSession={identity.refresh}
        role={identity.session?.role}
        signOutNotice={identity.signOutNotice}
      />
      <BiometricsEnabledToast app={identityKind} />
    </>
  );
}

export function MobileApplication({
  Navigation,
  runtime,
}: {
  Navigation: ComponentType<MobileNavigationProps>;
  runtime: MobileRuntime;
}) {
  const [fontsLoaded] = useFonts(fontAssets);
  const mobileRuntime = useMemo(() => runtime, [runtime]);

  if (!fontsLoaded) {
    return null;
  }

  // The last resort for the authentication flow, the providers, and the
  // navigators' own chrome; each navigator wraps its screens on its own
  // (recoveryScreenLayout) so a failed screen keeps the navigator (MOB-053).
  return (
    <SafeAreaProvider initialMetrics={windowMetrics}>
      {/* Each app's own «Algo salió mal» sentence (C02z, E-A13a). */}
      <RecoveryCopyProvider app={mobileRuntime.linkIdentityKind}>
        <RenderErrorBoundary>
          <MobileQueryProvider>
            <VerifiedLinkProvider
              allowedHosts={mobileRuntime.allowedLinkHosts}
              identityKind={mobileRuntime.linkIdentityKind}
              source={mobileRuntime.linkSource}
            >
              <MobileIdentityProvider manager={mobileRuntime.sessionManager}>
                <IdentityNavigation
                  Navigation={Navigation}
                  authenticationApi={mobileRuntime.authenticationApi}
                  apiBaseUrl={mobileRuntime.apiBaseUrl}
                  apiFetcher={mobileRuntime.apiFetcher}
                  emailRequestLog={mobileRuntime.emailRequestLog}
                  identityKind={mobileRuntime.linkIdentityKind}
                  installationIdentifier={mobileRuntime.installationIdentifier}
                  login={mobileRuntime.login}
                  pendingRegistrationStore={mobileRuntime.pendingRegistrationStore}
                  pushPlatform={mobileRuntime.pushPlatform}
                />
              </MobileIdentityProvider>
            </VerifiedLinkProvider>
          </MobileQueryProvider>
        </RenderErrorBoundary>
      </RecoveryCopyProvider>
      {/* Every screen is light: «auto» drew a white clock in Android's dark theme. */}
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}

import {
  AuthenticationFlow,
  EmailChangeLinkScreen,
  homeButtonLabel,
  type MobileNavigationProps,
  MobileQueryProvider,
  useTransientNotice,
} from "@pilates/mobile-core";
import { useCallback, useMemo, useState } from "react";
import { StyleSheet } from "react-native";
import { initialWindowMetrics, SafeAreaProvider } from "react-native-safe-area-context";

import { ImpersonationBanner } from "./impersonation/impersonation-banner";
import { createImpersonationApi } from "./impersonation/impersonation-api";
import { ImpersonationFrame } from "./impersonation/impersonation-frame";
import {
  ImpersonationContext,
  type ImpersonationNotice,
} from "./impersonation/impersonation-context";
import { AssistantWorkspaceProvider } from "./assistant/assistant-workspace";
import { roleNavigation } from "./navigation/role-tabs";
import { StaffPushNotifications } from "./notifications/staff-push-notifications";
import { StaffFetcherContext, unavailableFetcher } from "./staff-fetcher";
import { StaffRoleContext } from "./staff-role";

// Jest has no native metrics; the device fills them in before the first frame.
const windowMetrics = initialWindowMetrics ?? {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
};

const exitFailedMilliseconds = 5000;

export function StaffNavigation({
  accountId,
  apiFetcher,
  authenticationApi,
  authenticationIntent,
  impersonation,
  installationIdentifier,
  biometricLock,
  onAuthenticationIntentHandled,
  onLogin,
  onRecoveryCredential,
  pushPlatform,
  refreshSession,
  role,
}: MobileNavigationProps) {
  const fetcher = apiFetcher ?? unavailableFetcher;
  // FIX-039: the link the studio's email change sends to the new address is
  // confirmed here, signed in or not; it needs no session and starts none.
  // The intent, not its token: the same link opened again is tried again (audit 1-57).
  const [handledLink, setHandledLink] = useState<typeof authenticationIntent>(null);
  const emailChangeToken =
    authenticationIntent?.type === "confirm-email-change" && authenticationIntent !== handledLink
      ? authenticationIntent.token
      : null;
  // Told to the app too: Face ID's screen replaces this navigation after a sign-in, and its state
  // with it (follow-up 377).
  const forgetLink = () => {
    setHandledLink(authenticationIntent);
    if (authenticationIntent !== null) onAuthenticationIntentHandled?.(authenticationIntent);
  };
  const [notice, setNotice] = useState<string | null>(null);
  const [exitFailed, setExitFailed] = useState(false);
  const refresh = useCallback(() => refreshSession?.() ?? Promise.resolve(), [refreshSession]);
  const leave = useCallback(
    async (line: ImpersonationNotice, end: boolean) => {
      const name = impersonation?.staffMemberName ?? "";
      let left = true;
      if (end) {
        setExitFailed(false);
        try {
          await createImpersonationApi(fetcher).end();
        } catch {
          // The row may already have ended on the server; the refresh tells.
          left = false;
        }
      }
      setNotice(`${line} ${name}.`);
      try {
        await refresh();
      } catch {
        left = false;
        setNotice(null);
      }
      // Only the strip says it, so nothing shows when the refresh took her out.
      if (end && !left) setExitFailed(true);
    },
    [fetcher, impersonation?.staffMemberName, refresh],
  );
  const onExit = useCallback(() => void leave("Dejaste de ver la app como", true), [leave]);
  const onExpire = useCallback(
    () => void leave("Terminó el tiempo para ver la app como", false),
    [leave],
  );
  const clearNotice = useCallback(() => setNotice(null), []);
  useTransientNotice(exitFailed || undefined, exitFailedMilliseconds, () => setExitFailed(false));
  const impersonationState = useMemo(
    () => ({
      impersonation: impersonation ?? null,
      notice,
      clearNotice,
      exit: onExit,
      refreshSession: refresh,
    }),
    [clearNotice, impersonation, notice, onExit, refresh],
  );

  if (emailChangeToken !== null) {
    return (
      <EmailChangeLinkScreen
        api={authenticationApi}
        audience="staff"
        doneLabel={homeButtonLabel(role)}
        onDone={forgetLink}
        opened={authenticationIntent ?? undefined}
        token={emailChangeToken}
      />
    );
  }

  if (role !== undefined && role !== "client") {
    const AuthenticatedStaffNavigation = roleNavigation[role];
    const navigator = (
      <StaffPushNotifications
        fetcher={fetcher}
        installationIdentifier={installationIdentifier}
        platform={pushPlatform}
        registrationEnabled={impersonation === undefined}
        role={role}
      >
        {({ onReady, ref }) => <AuthenticatedStaffNavigation onReady={onReady} ref={ref} />}
      </StaffPushNotifications>
    );
    return (
      <MobileQueryProvider accountId={accountId}>
        <StaffFetcherContext.Provider value={fetcher}>
          <AssistantWorkspaceProvider>
            <StaffRoleContext.Provider value={role}>
              <ImpersonationContext.Provider value={impersonationState}>
                {impersonation === undefined ? (
                  navigator
                ) : (
                  <SafeAreaProvider initialMetrics={windowMetrics} style={styles.underBanner}>
                    <ImpersonationFrame
                      banner={
                        <ImpersonationBanner
                          exitFailed={exitFailed}
                          impersonation={impersonation}
                          onExit={onExit}
                          onExpire={onExpire}
                        />
                      }
                    >
                      {navigator}
                    </ImpersonationFrame>
                  </SafeAreaProvider>
                )}
              </ImpersonationContext.Provider>
            </StaffRoleContext.Provider>
          </AssistantWorkspaceProvider>
        </StaffFetcherContext.Provider>
      </MobileQueryProvider>
    );
  }
  return (
    <AuthenticationFlow
      allowClientRegistration={false}
      api={authenticationApi}
      intent={
        authenticationIntent?.type === "verify-email" ||
        authenticationIntent?.type === "confirm-email-change"
          ? null
          : authenticationIntent
      }
      biometricLock={biometricLock}
      onIntentHandled={onAuthenticationIntentHandled}
      onLogin={onLogin}
      onRecoveryCredential={onRecoveryCredential}
    />
  );
}
const styles = StyleSheet.create({
  underBanner: { flex: 1 },
});

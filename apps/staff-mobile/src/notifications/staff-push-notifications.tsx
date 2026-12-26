import {
  PushNotificationsProvider,
  type PushPayload,
  type PushPlatform,
  usePendingUntilReady,
  usePushNotifications,
} from "@pilates/mobile-core";
import { type ParamListBase, useNavigationContainerRef } from "@react-navigation/native";
import { type ReactNode, useCallback, useEffect } from "react";

import { staffNotificationDestination, type StaffRole } from "./notification-destinations";

const unavailableInstallation = () => Promise.reject(new Error("No installation identifier"));

type NavigationHandle = {
  ref: ReturnType<typeof useNavigationContainerRef<ParamListBase>>;
  onReady: () => void;
};

// ADR-0067: Staff meet the explanation when their role's home first loads.
function OfferOnHome() {
  const { offerPermission } = usePushNotifications();
  useEffect(() => {
    offerPermission();
  }, [offerPermission]);
  return null;
}

// NOT-002: a tapped push opens the screen the inbox would open for it.
export function StaffPushNotifications({
  children,
  fetcher,
  installationIdentifier = unavailableInstallation,
  platform,
  registrationEnabled = true,
  role,
}: {
  children: (navigation: NavigationHandle) => ReactNode;
  fetcher: typeof globalThis.fetch;
  installationIdentifier?: () => Promise<string>;
  platform?: PushPlatform;
  /** FUT-001: off while an Administrator sees the app as a Staff Member. */
  registrationEnabled?: boolean;
  role: StaffRole;
}) {
  const ref = useNavigationContainerRef<ParamListBase>();
  const open = useCallback(
    (payload: PushPayload) => {
      const route = staffNotificationDestination(
        role,
        payload.destinationType,
        payload.destinationId,
        payload.type,
      );
      if (route !== null) ref.navigate(...route);
    },
    [ref, role],
  );
  const opener = usePendingUntilReady(open);

  return (
    <PushNotificationsProvider
      fetcher={fetcher}
      offerAfterBiometrics
      installationId={installationIdentifier}
      onOpen={opener.deliver}
      permissionReason="Te avisamos cuando cambie una clase o haya algo por revisar."
      permissionTitle="Entérate al momento"
      platform={platform}
      registrationEnabled={registrationEnabled}
    >
      <OfferOnHome />
      {children({ ref, onReady: opener.onReady })}
    </PushNotificationsProvider>
  );
}

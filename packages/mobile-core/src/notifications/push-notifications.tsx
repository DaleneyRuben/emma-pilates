import {
  getGetUnreadNotificationCountQueryKey,
  getListNotificationsQueryKey,
  markNotificationRead,
  useGetUnreadNotificationCount,
} from "@pilates/api-contracts";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";

import { parsePushPayload, type PushPayload } from "./push-payload";
import { useBiometricOfferOpen, useBiometricOfferOnScreen } from "../auth/identity-provider";
import { PushPermissionSheet } from "./push-permission-sheet";
import type { PushPermissionStatus, PushPlatform } from "./push-platform";
import { createPushRegistrar } from "./push-registration";

/** An action's own words for the offer sheet (walkthrough n.º 9, C11n). */
export type PermissionOfferCopy = { reason: string; title: string };

export type PushNotificationsState = {
  /** Null until known, and always without a push platform (tests, web). */
  permissionStatus: PushPermissionStatus | null;
  /**
   * Offers the explanation sheet after an action that makes push useful, in
   * the app's words or the action's own; one thirty-day «Ahora no» for all.
   */
  offerPermission: (copy?: PermissionOfferCopy) => void;
  openSettings: () => void;
};

const inactive: PushNotificationsState = {
  permissionStatus: null,
  offerPermission: () => undefined,
  openSettings: () => undefined,
};

export const PushNotificationsContext = createContext<PushNotificationsState>(inactive);

export function usePushNotifications(): PushNotificationsState {
  return useContext(PushNotificationsContext);
}

const snoozeKey = "pilates-push-permission-snoozed-until";
const snoozeMs = 30 * 24 * 60 * 60 * 1000;

type PushNotificationsProviderProps = PropsWithChildren<{
  fetcher: typeof globalThis.fetch;
  installationId: () => Promise<string>;
  now?: () => number;
  /**
   * Staff (owner, 2026-12-25): the home's offer opens as soon as «¿Entrar con
   * Face ID?» has left the screen, instead of at the next launch.
   */
  offerAfterBiometrics?: boolean;
  /** Routes a tapped notification once its entry is marked read. */
  onOpen: (payload: PushPayload) => void;
  permissionReason: string;
  /** The sheet's title; «¿Te avisamos?» unless the app gives its own (walkthrough n.º 16). */
  permissionTitle?: string;
  platform?: PushPlatform;
  /**
   * FUT-001: false while an Administrator sees the app as a Staff Member, so
   * this installation never becomes that Staff Member's push destination and
   * the permission is not offered in their name.
   */
  registrationEnabled?: boolean;
}>;

// Mounted only while an Account is signed in (NOT-002): registers this
// installation, routes taps, and keeps the app badge on the unread count.
export function PushNotificationsProvider({
  children,
  fetcher,
  installationId,
  now = Date.now,
  offerAfterBiometrics = false,
  onOpen,
  permissionReason,
  permissionTitle,
  platform,
  registrationEnabled = true,
}: PushNotificationsProviderProps) {
  const queryClient = useQueryClient();
  const [permissionStatus, setPermissionStatus] = useState<PushPermissionStatus | null>(null);
  const [offering, setOffering] = useState(false);
  const [offerCopy, setOfferCopy] = useState<PermissionOfferCopy | null>(null);
  const onOpenRef = useRef(onOpen);
  useLayoutEffect(() => {
    onOpenRef.current = onOpen;
  });

  const register = useMemo(
    () =>
      platform === undefined
        ? undefined
        : createPushRegistrar({ fetcher, installationId, platform }),
    [fetcher, installationId, platform],
  );
  const sync = useCallback(
    () =>
      platform
        ?.getPermissionStatus()
        .then((status) => {
          setPermissionStatus(status);
          if (!registrationEnabled) return undefined;
          return register?.();
        })
        .catch(() => undefined),
    [platform, register, registrationEnabled],
  );

  const refreshInbox = useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: getGetUnreadNotificationCountQueryKey() }),
        queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() }),
      ]),
    [queryClient],
  );

  // Registration follows the token and any permission change made in Settings.
  useEffect(() => {
    if (platform === undefined) return undefined;
    void sync();
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") void sync();
    });
    const removeTokenListener = platform.onPushTokenChange(() => void sync());
    return () => {
      appState.remove();
      removeTokenListener();
    };
  }, [platform, sync]);

  // ADR-0036: a tap is parsed strictly and marked read before it routes; an
  // entry another Account owns (404) opens nothing.
  useEffect(() => {
    if (platform === undefined) return undefined;
    let mounted = true;
    const open = async (data: unknown) => {
      const payload = parsePushPayload(data);
      if (payload === null) return;
      const status = await markNotificationRead(payload.notificationId, undefined, fetcher).then(
        (response): number => response.status,
        () => null,
      );
      void refreshInbox();
      if (mounted && status !== 404) onOpenRef.current(payload);
    };
    const removeTapListener = platform.onNotificationTap((data) => void open(data));
    const removeReceivedListener = platform.onNotificationReceived(() => void refreshInbox());
    void platform.takeLaunchTap().then((data) => (data == null ? undefined : open(data)));
    return () => {
      mounted = false;
      removeTapListener();
      removeReceivedListener();
    };
  }, [fetcher, platform, refreshInbox]);

  // ADR-0069: the badge is the Account's authoritative unread count.
  const unread = useGetUnreadNotificationCount({
    fetcher,
    query: { enabled: platform !== undefined },
  });
  const unreadCount = unread.data?.status === 200 ? unread.data.data.unread : null;
  useEffect(() => {
    if (platform !== undefined && unreadCount !== null) void platform.setBadgeCount(unreadCount);
  }, [platform, unreadCount]);
  useEffect(
    () => () => {
      void platform?.setBadgeCount(0);
    },
    [platform],
  );

  // iOS presents one modal at a time: wait for «¿Entrar con Face ID?».
  const biometricOfferOpen = useBiometricOfferOpen();
  // Follow-up 340 (decision 1): once it was offered in this launch, the Client's
  // home's own offer waits for the next one; an offer she asks for with its
  // own words («Avísame») still opens once it is answered.
  const [biometricOfferedThisLaunch, setBiometricOfferedThisLaunch] = useState(false);
  if (biometricOfferOpen && !biometricOfferedThisLaunch) setBiometricOfferedThisLaunch(true);
  const biometricOfferOnScreen = useBiometricOfferOnScreen();
  const homeOfferWaits = offerAfterBiometrics ? biometricOfferOnScreen : biometricOfferedThisLaunch;
  const offerPermission = useCallback(
    (copy?: PermissionOfferCopy) => {
      if (platform === undefined || !registrationEnabled) return;
      void (async () => {
        if ((await platform.getPermissionStatus()) !== "undetermined") return;
        const snoozedUntil = Number((await AsyncStorage.getItem(snoozeKey)) ?? 0);
        if (snoozedUntil > now()) return;
        setOfferCopy(copy ?? null);
        setOffering(true);
      })();
    },
    [now, platform, registrationEnabled],
  );

  const accept = useCallback(async () => {
    setOffering(false);
    if (platform === undefined) return;
    await platform.prepareChannels();
    setPermissionStatus(await platform.requestPermission());
    await register?.();
  }, [platform, register]);

  const decline = useCallback(async () => {
    setOffering(false);
    await AsyncStorage.setItem(snoozeKey, String(now() + snoozeMs));
  }, [now]);

  const value = useMemo(
    () => ({
      permissionStatus,
      offerPermission,
      openSettings: () => void platform?.openSettings(),
    }),
    [offerPermission, permissionStatus, platform],
  );

  return (
    <PushNotificationsContext.Provider value={value}>
      {children}
      <PushPermissionSheet
        onAccept={() => void accept()}
        onDecline={() => void decline()}
        reason={offerCopy?.reason ?? permissionReason}
        title={offerCopy?.title ?? permissionTitle}
        visible={offering && !biometricOfferOpen && !(homeOfferWaits && offerCopy === null)}
      />
    </PushNotificationsContext.Provider>
  );
}

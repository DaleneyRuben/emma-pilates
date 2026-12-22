import { notifyManager, onlineManager, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useSyncExternalStore } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Text } from "./text";
import { colors, spacing } from "./tokens";

export function useIsOnline(): boolean {
  const [online, setOnline] = useState(() => onlineManager.isOnline());

  useEffect(() => onlineManager.subscribe(setOnline), []);

  return online;
}

// What fetch says when it cannot reach a server. On a phone it is Expo's, a
// plain Error that starts with «fetch failed: »; React Native, browsers and
// Node throw a TypeError.
const networkFailure = /network request failed|failed to fetch|fetch failed|load failed/i;
const expoFetchFailure = /^fetch failed: /;
// Expo says the same of a request the app cancelled and of a redirect, which is an answer.
const notTheNetwork = /cancell?ed|operation was aborted|redirect is not allowed/i;

const failedToConnect = (error: unknown) => {
  if (!(error instanceof Error) || notTheNetwork.test(error.message)) return false;
  return error instanceof TypeError
    ? networkFailure.test(error.message)
    : expoFetchFailure.test(error.message);
};

/**
 * FIX-090: true while a query on a mounted screen last failed to connect (a
 * bug's TypeError does not count). The device can report a network while the
 * API is out of reach; an answer from the API, even an error, means it is
 * reachable.
 */
function useApiUnreachable(): boolean {
  const queryClient = useQueryClient();
  const [unreachable, setUnreachable] = useState(false);

  useEffect(() => {
    const cache = queryClient.getQueryCache();
    const check = () =>
      setUnreachable(
        cache
          .getAll()
          .some(
            (query) =>
              query.getObserversCount() > 0 &&
              query.state.status === "error" &&
              failedToConnect(query.state.error),
          ),
      );
    check();
    // The cache also speaks while a screen renders a new query; its news
    // reach the state after that render, as with TanStack's own observers.
    return cache.subscribe(notifyManager.batchCalls(check));
  }, [queryClient]);

  return unreachable;
}

/** True while the device is offline or the API is out of reach: when «Sin conexión» is true. */
export function useConnectionLost(): boolean {
  const online = useIsOnline();
  const unreachable = useApiUnreachable();
  return !online || unreachable;
}

// C02i3: a screen that says «Sin conexión» itself (Inicio's aviso strip)
// owns the notice while it is focused, and the top banner steps aside.
let owners = 0;
const ownerListeners = new Set<() => void>();
const subscribeOwners = (listener: () => void) => {
  ownerListeners.add(listener);
  return () => ownerListeners.delete(listener);
};
const changeOwners = (by: number) => {
  owners += by;
  ownerListeners.forEach((listener) => listener());
};

/** While `active`, the calling screen shows its own offline notice and the banner hides. */
export function useOwnOfflineNotice(active: boolean) {
  useEffect(() => {
    if (!active) return undefined;
    changeOwners(1);
    return () => changeOwners(-1);
  }, [active]);
}

/** The one «Sin conexión» banner, above every screen of both apps: white `cuerpo` on 600. */
export function OfflineBanner() {
  const connectionLost = useConnectionLost();
  const owned = useSyncExternalStore(subscribeOwners, () => owners > 0);

  if (!connectionLost || owned) return null;

  // Walkthrough n.º 71: the banner sits above the screens, so it keeps the
  // clock and the island clear itself; the screens below then measure no
  // top inset of their own.
  return (
    <SafeAreaView edges={["top"]} style={styles.area}>
      <View accessibilityRole="alert" style={styles.banner}>
        <Text style={styles.text} tone="onDark" variant="cuerpo">
          Sin conexión. Mostrando lo último guardado.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  area: { backgroundColor: colors.primary },
  banner: {
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  text: { textAlign: "center" },
});

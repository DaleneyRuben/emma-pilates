import { notifyManager, onlineManager, useQueryClient } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState, useSyncExternalStore } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { failedToConnect } from "../api/connection-error";
import { Text } from "./text";
import { colors, spacing } from "./tokens";

export function useIsOnline(): boolean {
  const [online, setOnline] = useState(() => onlineManager.isOnline());

  useEffect(() => onlineManager.subscribe(setOnline), []);

  return online;
}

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

/**
 * Whether a screen has to show its load failure. While «Sin conexión.
 * Mostrando lo último guardado» is up, an answer already saved shows instead
 * (owner, 2026-12-22); without one, or when the server answers badly, it fails.
 */
export function useLoadFailed(query: {
  data: { status: number } | undefined;
  error: unknown;
  fetchStatus: string;
  isError: boolean;
}): boolean {
  const lost = useConnectionLost();
  // With the phone offline a first read waits, paused, without failing.
  if (query.data === undefined) return query.isError || query.fetchStatus === "paused";
  // Its own error is read too: the strip hears of it one render later.
  const saved = query.data.status === 200 && (lost || failedToConnect(query.error));
  return query.data.status !== 200 || (query.isError && !saved);
}

/** How many mounted components hold something of the banner's, and the news of it. */
function createHolders() {
  let holders = 0;
  const listeners = new Set<() => void>();
  const change = (by: number) => {
    holders += by;
    listeners.forEach((listener) => listener());
  };
  return {
    held: () => holders > 0,
    hold: () => {
      change(1);
      return () => change(-1);
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

// C02i3: a screen that says «Sin conexión» itself (Inicio's aviso strip)
// owns the notice while it is focused, and the top banner steps aside.
const owners = createHolders();

/** While `active`, the calling screen shows its own offline notice and the banner hides. */
export function useOwnOfflineNotice(active: boolean) {
  useEffect(() => (active ? owners.hold() : undefined), [active]);
}

const covers = createHolders();

/** The dark clock of a pale page over the whole screen, the strip included. */
export function CoveringClock() {
  useEffect(() => covers.hold(), []);
  return <StatusBar style="dark" />;
}

/** The light clock of a Rosa profundo strip, unless a pale page covers it. */
export function StripClock() {
  const covered = useSyncExternalStore(covers.subscribe, covers.held);
  return covered ? null : <StatusBar style="light" />;
}

/** The one «Sin conexión» banner, above every screen of both apps: white `cuerpo` on 600. */
export function OfflineBanner() {
  const connectionLost = useConnectionLost();
  const owned = useSyncExternalStore(owners.subscribe, owners.held);

  if (!connectionLost || owned) return null;

  // Walkthrough n.º 71: the banner sits above the screens, so it keeps the
  // clock and the island clear itself; the screens below then measure no
  // top inset of their own.
  return (
    <SafeAreaView edges={["top"]} style={styles.area}>
      {/* The strip runs behind the clock, which was black on it (owner, 2026-12-22). */}
      <StripClock />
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

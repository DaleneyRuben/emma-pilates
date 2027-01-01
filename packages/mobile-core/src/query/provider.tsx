import NetInfo from "@react-native-community/netinfo";
import { QueryClientProvider, focusManager, onlineManager } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AppState, StyleSheet } from "react-native";
import {
  SafeAreaFrameContext,
  SafeAreaInsetsContext,
  SafeAreaProvider,
} from "react-native-safe-area-context";

import { OfflineBanner } from "../ui/offline-banner";
import { createMobileQueryClient } from "./client";
import {
  createMobilePersister,
  keepsPersistableAnswer,
  persistedCacheMaxAgeMilliseconds,
  persistedCacheVersion,
} from "./persistence";

const queryClient = createMobileQueryClient();
const offlineRecheckMilliseconds = 10_000;

// Walkthrough n.º 71: the signed-in provider sits inside the app-wide one,
// and only the outermost draws the offline banner.
const OfflineBannerShown = createContext(false);

export function clearMobileQueryCache(): void {
  queryClient.clear();
}

/**
 * What stands under the strip measures its own safe areas: with the strip over
 * it, the phone's top bar is already taken, and the app's room for it doubled.
 */
function UnderBanner({ children }: PropsWithChildren) {
  const insets = useContext(SafeAreaInsetsContext);
  const frame = useContext(SafeAreaFrameContext);
  // Kept from the first render: the provider only reads it once.
  const [metrics] = useState(insets === null || frame === null ? null : { frame, insets });
  if (metrics === null) return children;
  return (
    <SafeAreaProvider initialMetrics={metrics} style={styles.underBanner}>
      {children}
    </SafeAreaProvider>
  );
}

type MobileQueryProviderProps = PropsWithChildren<{
  accountId?: string;
}>;

export function MobileQueryProvider({ accountId, children }: MobileQueryProviderProps) {
  useEffect(() => {
    if (AppState === undefined || NetInfo === undefined) {
      return undefined;
    }

    // Walkthrough n.º 71: a reconnect event can be missed (a network
    // switch, a Simulator), which left the app offline until relaunched.
    // Offline, it asks again in the foreground and every few seconds; back
    // online, React Query resumes and refetches the paused queries.
    const recheck = () => {
      if (onlineManager.isOnline() || typeof NetInfo.fetch !== "function") return;
      void NetInfo.fetch()
        .then((state) => onlineManager.setOnline(state.isConnected === true))
        .catch(() => undefined);
    };
    const appStateSubscription = AppState.addEventListener("change", (state) => {
      focusManager.setFocused(state === "active");
      if (state === "active") recheck();
    });
    const networkSubscription = NetInfo.addEventListener((state) => {
      onlineManager.setOnline(state.isConnected === true);
    });
    const recheckTimer = setInterval(recheck, offlineRecheckMilliseconds);

    return () => {
      appStateSubscription.remove();
      networkSubscription();
      clearInterval(recheckTimer);
    };
  }, []);

  const persistOptions = useMemo(
    () =>
      accountId === undefined
        ? null
        : {
            buster: persistedCacheVersion,
            dehydrateOptions: {
              shouldDehydrateQuery: keepsPersistableAnswer,
            },
            maxAge: persistedCacheMaxAgeMilliseconds,
            persister: createMobilePersister(accountId),
          },
    [accountId],
  );

  const bannerShown = useContext(OfflineBannerShown);
  const content = (
    <OfflineBannerShown.Provider value>
      {bannerShown ? null : <OfflineBanner />}
      {bannerShown ? children : <UnderBanner>{children}</UnderBanner>}
    </OfflineBannerShown.Provider>
  );

  if (persistOptions === null) {
    return <QueryClientProvider client={queryClient}>{content}</QueryClientProvider>;
  }

  return (
    <PersistQueryClientProvider
      client={queryClient}
      key={accountId}
      persistOptions={persistOptions}
    >
      {content}
    </PersistQueryClientProvider>
  );
}

const styles = StyleSheet.create({ underBanner: { flex: 1 } });

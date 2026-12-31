import {
  createDefaultMobileRuntime,
  createNativeCredentialStore,
  createNativeEmailRequestLog,
  createNativePendingRegistrationStore,
  MobileApplication,
  type MobileRuntime,
} from "@pilates/mobile-core";
import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { ClientNavigation } from "./src/navigation";
import { useTabletOrientation } from "./src/tablet-orientation";

export default function App({ runtime }: { runtime?: MobileRuntime }) {
  useTabletOrientation();
  const mobileRuntime = useMemo(
    () =>
      runtime ??
      createDefaultMobileRuntime({
        acceptedIdentityKind: "client",
        credentialStore: createNativeCredentialStore("client"),
        emailRequestLog: createNativeEmailRequestLog("client"),
        pendingRegistrationStore: createNativePendingRegistrationStore("client"),
      }),
    [runtime],
  );

  // Gestures (the PDF viewer's pinch zoom on Android, staff OTA after 1.5.0)
  // need the gesture root; nothing uses it yet and it lays out as before.
  return (
    <GestureHandlerRootView style={styles.root}>
      <MobileApplication Navigation={ClientNavigation} runtime={mobileRuntime} />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });

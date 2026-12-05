import {
  createDefaultMobileRuntime,
  createNativeCredentialStore,
  MobileApplication,
  type MobileRuntime,
} from "@pilates/mobile-core";
import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { StaffNavigation } from "./src/navigation";

export default function App({ runtime }: { runtime?: MobileRuntime }) {
  const mobileRuntime = useMemo(
    () =>
      runtime ??
      createDefaultMobileRuntime({
        acceptedIdentityKind: "staff",
        credentialStore: createNativeCredentialStore("staff"),
      }),
    [runtime],
  );

  // Gestures (the PDF viewer's pinch zoom on Android, staff OTA after 1.5.0)
  // need the gesture root; nothing uses it yet and it lays out as before.
  return (
    <GestureHandlerRootView style={styles.root}>
      <MobileApplication Navigation={StaffNavigation} runtime={mobileRuntime} />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });

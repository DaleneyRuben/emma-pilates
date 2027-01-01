import { StyleSheet, View } from "react-native";

import { Screen } from "./screen";
import { StateScreen } from "./state-screen";

/**
 * An app opened with a saved session and no answer from the server (owner,
 * 2026-12-22; C02z2, 02Tz2, E-A13c, E-A13cT): the block of «Algo salió mal» in the middle of the
 * screen, at most 400 pt wide so a tablet's button keeps a normal width.
 */
export function UnreachableScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <Screen>
      <View style={styles.column} testID="unreachable-column">
        <StateScreen
          icon="alert"
          iconSize={30}
          iconTone="destructivo"
          layout="middle"
          note="Revisa tu conexión e inténtalo de nuevo."
          noteTone="destructivo"
          primaryAction={{ label: "Reintentar", onPress: onRetry }}
          testID="unreachable-screen"
          testIDPrefix="unreachable-screen"
          title="No pudimos conectarnos"
          titleTone="destructivo"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: "center", flex: 1, maxWidth: 400, width: "100%" },
});

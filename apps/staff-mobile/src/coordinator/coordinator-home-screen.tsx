import { Screen, spacing, TextButton } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet } from "react-native";

import { useOwnRoleLabel } from "../profile/staff-labels";
import { RootHeader } from "../ui/root-header";

/**
 * E-K06 Inicio, the Coordinator's first tab. A stub from P0C so her tabs and
 * «Para contactar» (now pushed from here) work; ST-COORD-HOME builds the board.
 */
export function CoordinatorHomeScreen() {
  const navigation = useNavigation<{ navigate: (screen: "ContactList") => void }>();
  const roleLabel = useOwnRoleLabel();
  return (
    <Screen style={styles.screen} testID="stub-coordinator-home">
      <RootHeader bell eyebrow={roleLabel} title="Inicio" />
      <TextButton
        label="Ver todas"
        onPress={() => navigation.navigate("ContactList")}
        testID="coordinator-home-contacts"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.md, paddingHorizontal: spacing.lg },
});

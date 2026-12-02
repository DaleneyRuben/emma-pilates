import { Screen, ScreenTopBar, spacing } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet } from "react-native";

import { ClassHistoryTab } from "./class-history-tab";

/**
 * 07T: «Ver todo el historial» opens her whole history as its own page, back
 * to Mis reservas, with each month's classes as cards two to a row.
 */
export function ClassHistoryScreen() {
  const navigation = useNavigation();
  return (
    <Screen style={styles.screen}>
      <ScreenTopBar backLabel="Mis reservas" onBack={() => navigation.goBack()} title="Historial" />
      <ClassHistoryTab />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.md },
});

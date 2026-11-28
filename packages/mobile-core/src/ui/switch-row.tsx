import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

/**
 * A switch's 52 × 32 track (staff pick E3 C; C10b, C17e): off, a 400 thumb on
 * a 50 track ringed in 400 (no 200 fill, FIX-089); on, a white thumb on 600.
 */
export function SwitchTrack({ on }: { on: boolean }) {
  return (
    <View style={[styles.track, on && styles.trackOn]}>
      <View style={[styles.thumb, on && styles.thumbOn]} />
    </View>
  );
}

/** A labelled switch row, the whole row one target (C10y's «Guardar para próximos pagos»). */
export function SwitchRow({
  label,
  onChange,
  testID,
  value,
}: {
  label: string;
  onChange: (value: boolean) => void;
  testID?: string;
  value: boolean;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={styles.row}
      testID={testID}
    >
      <Text style={styles.label} variant="titulo-fila">
        {label}
      </Text>
      <SwitchTrack on={value} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { flex: 1 },
  row: { alignItems: "center", flexDirection: "row", gap: spacing.md, minHeight: 44 },
  thumb: {
    backgroundColor: colors.borderStrong,
    borderRadius: radii.pill,
    height: 23,
    width: 23,
  },
  thumbOn: { alignSelf: "flex-end", backgroundColor: colors.onPrimary },
  track: {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.borderStrong,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    height: 32,
    justifyContent: "center",
    paddingHorizontal: 3,
    width: 52,
  },
  trackOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});

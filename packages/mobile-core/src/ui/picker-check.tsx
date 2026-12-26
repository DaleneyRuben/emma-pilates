import { StyleSheet, View } from "react-native";
import { Polyline } from "react-native-svg";

import { LineIcon } from "./line-icon";
import { colors } from "./tokens";

/**
 * The selected row's check in a picker sheet (follow-up 74): Rosa profundo,
 * with an empty slot of the same width on the other rows. `disc` draws the
 * Branch list's circles (C03e): filled on the chosen row, outlined elsewhere.
 */
export function PickerCheck({
  disc = false,
  selected,
  testID,
}: {
  disc?: boolean;
  selected: boolean;
  testID?: string;
}) {
  if (disc) {
    return (
      <View style={[styles.disc, selected && styles.discOn]} testID={selected ? testID : undefined}>
        {selected ? <Check color={colors.white} size={14} /> : null}
      </View>
    );
  }
  if (!selected) return <View style={{ height: 20, width: 20 }} />;
  return <Check color={colors.primary} size={20} testID={testID} />;
}

function Check({ color, size, testID }: { color: string; size: number; testID?: string }) {
  return (
    <LineIcon color={color} size={size} strokeWidth={size === 14 ? 2 : 1.4} testID={testID}>
      <Polyline points="4.5,12.5 9.5,17.5 19.5,7" />
    </LineIcon>
  );
}

const styles = StyleSheet.create({
  disc: {
    alignItems: "center",
    borderColor: colors.primary,
    borderRadius: 11,
    borderWidth: 1.5,
    height: 22,
    justifyContent: "center",
    width: 22,
  },
  discOn: { backgroundColor: colors.primary },
});

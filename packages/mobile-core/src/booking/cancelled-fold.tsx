import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "../ui/text";
import { spacing } from "../ui/tokens";

/** Cancelled classes, folded at the end: «N canceladas por mínimo · Ver». */
export function CancelledFold({
  children,
  count,
  reason = "por mínimo",
  testID = "cancelled-fold",
}: {
  children: ReactNode;
  count: number;
  reason?: string;
  testID?: string;
}) {
  const [open, setOpen] = useState(false);
  if (count === 0) return null;
  const summary = [count, count === 1 ? "cancelada" : "canceladas", reason]
    .filter((part) => part !== "")
    .join(" ");
  return (
    <View style={styles.fold} testID={testID}>
      <Pressable
        accessibilityLabel={`${summary}, ${open ? "Ocultar" : "Ver"}`}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        style={styles.foldLine}
      >
        <Text variant="secundario">{summary}</Text>
        <Text variant="enlace">{open ? "Ocultar" : "Ver"}</Text>
      </Pressable>
      {open ? children : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fold: { gap: spacing.sm },
  foldLine: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: spacing.xs,
  },
});

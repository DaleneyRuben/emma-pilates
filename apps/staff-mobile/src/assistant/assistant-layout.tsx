import { spacing } from "@pilates/mobile-core";
import { Children, type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { useIsTablet } from "../ui/use-is-tablet";

// Tablet keeps forms and single-item screens in a width-constrained, centered
// card instead of stretching them edge to edge.
export function CenteredCard({
  children,
  maxWidth,
  style,
}: {
  children: ReactNode;
  maxWidth: number;
  style?: StyleProp<ViewStyle>;
}) {
  const tablet = useIsTablet();
  return (
    <View style={[styles.column, tablet && { maxWidth }, style]} testID="assistant-centered-card">
      {children}
    </View>
  );
}

// A single column on phones and, on tablets, rows of two equal columns 12 pt
// apart that reach both gutters (E-P01T «cuadricula»). An odd last card keeps
// its column beside an empty one.
export function TabletGrid({ children, testID }: { children: ReactNode; testID: string }) {
  const tablet = useIsTablet();
  if (!tablet) {
    return (
      <View style={styles.list} testID={testID}>
        {children}
      </View>
    );
  }
  const cards = Children.toArray(children);
  const rows: ReactNode[][] = [];
  for (let index = 0; index < cards.length; index += 2) rows.push(cards.slice(index, index + 2));
  return (
    <View style={styles.list} testID={testID}>
      {rows.map((row, index) => (
        <View key={index} style={styles.row} testID={`${testID}-row`}>
          {row.map((card, column) => (
            <View key={column} style={styles.cell} testID={`${testID}-cell`}>
              {card}
            </View>
          ))}
          {row.length === 1 ? <View style={styles.cell} testID={`${testID}-cell`} /> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { flexBasis: 0, flexGrow: 1, flexShrink: 1 },
  column: { alignSelf: "center", flex: 1, gap: spacing.md, width: "100%" },
  list: { gap: spacing.md },
  row: { flexDirection: "row", gap: spacing.md },
});

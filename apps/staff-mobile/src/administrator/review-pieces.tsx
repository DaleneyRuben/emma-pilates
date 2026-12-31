import {
  NoticeRow,
  spacing,
  StatePill,
  surfaces,
  Text,
  useInDetailPanel,
  useIsTablet,
} from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

/**
 * Pieces the Administrator's review boards share (E-D41a, D43, D44): the
 * tablet's 560 column, the 600 hero with a person, the `datos` between lines and
 * a row tag.
 */

/** D41T/D43T/D44T: the body in a centred 560 column; the header stays at the gutter. */
export function ReviewColumn({ children }: { children: ReactNode }) {
  // Beside its list the body fills the panel.
  const inPanel = useInDetailPanel();
  const tablet = useIsTablet() && !inPanel;
  return (
    <View style={[styles.column, tablet && styles.tablet]} testID="review-column">
      {children}
    </View>
  );
}

/** The boards' `datos`: keys in `compacto`, values in `compacto-600`, with no lines (follow-up 370). */
export function DataCard({
  rows,
  testID,
}: {
  rows: readonly { label: string; value: string }[];
  testID?: string;
}) {
  return (
    <View style={styles.data} testID={testID}>
      {rows.map((row) => (
        <View
          accessibilityLabel={`${row.label}: ${row.value}`}
          accessible
          key={row.label}
          style={styles.row}
        >
          <Text variant="compacto">{row.label}</Text>
          <Text style={styles.value} variant="compacto-600">
            {row.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** D44/D43: the 600 hero, an optional face beside the Lora name, one white line. */
export function PersonHero({
  face,
  large = false,
  line,
  name,
  testID,
}: {
  face?: ReactNode;
  /** E-D43: a name alone is 28 with its line at 15; beside a face (E-D44), 26 and 14. */
  large?: boolean;
  line: string;
  name?: string;
  testID: string;
}) {
  return (
    <View style={styles.hero} testID={testID}>
      {name === undefined ? null : (
        <View style={styles.identity}>
          {face}
          <Text style={styles.name} tone="onRose" variant={large ? "codigo" : "cifra"}>
            {name}
          </Text>
        </View>
      )}
      <Text tone="onRose" variant={large ? "cuerpo" : "compacto"}>
        {line}
      </Text>
    </View>
  );
}

/** A row's tag: filled for «Asistió», outlined for «Faltó» / «Pagada» / «Incluida». */
export function RowTag({ filled = false, label }: { filled?: boolean; label: string }) {
  return <StatePill tone={filled ? "soft" : "outline"}>{label}</StatePill>;
}

/** §7b: a failed decision, in red. */
export function FailureNotice({ message }: { message: string | null }) {
  if (message === null) return null;
  return (
    <View accessibilityLabel={message} accessibilityRole="alert">
      <NoticeRow bordered danger message={message} />
    </View>
  );
}

/** Booking ADR-0015: the reason of a refusal, which the other person reads, is 1 to 300 characters. */
export const reasonMaxLength = 300;

/** The first word of a name, as the boards address people («Motivo para Gabriela»). */
export const firstNameOf = (name: string) => name.trim().split(/\s+/)[0] ?? name;

const styles = StyleSheet.create({
  column: { alignSelf: "center", flex: 1, width: "100%" },
  data: surfaces.card,
  hero: {
    ...surfaces.emphasis,
    gap: spacing.smd,
    paddingBottom: spacing.xlSm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lgXl,
  },
  identity: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  name: { flex: 1 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 44,
    paddingVertical: spacing.md,
  },
  tablet: { maxWidth: 560 },
  value: { flexShrink: 1, textAlign: "right" },
});

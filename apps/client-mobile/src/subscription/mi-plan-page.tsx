import {
  FootScrollView,
  Screen,
  ScreenTopBar,
  spacing,
  Text,
  useWideScreen,
} from "@pilates/mobile-core";
import type { ReactElement, ReactNode } from "react";
import { type RefreshControlProps, StyleSheet, useWindowDimensions, View } from "react-native";

import { useBackLabel } from "../ui/back-label";

/** «MI PLAN · ACTIVO», the Plan's name and its day, on the left in every state (rule R20). */
export function MiPlanHead({
  eyebrow = false,
  lines = [],
  state = null,
  title,
}: {
  eyebrow?: boolean;
  lines?: readonly string[];
  state?: string | null;
  title?: string;
}) {
  return (
    <View style={styles.head} testID="subscription-hero">
      {eyebrow ? (
        <Text tone="onRose" variant="etiqueta">
          {state === null ? "Mi plan" : `Mi plan · ${state}`}
        </Text>
      ) : null}
      {title === undefined ? null : (
        <Text accessibilityRole="header" variant="titulo-pagina">
          {title}
        </Text>
      )}
      {lines.map((line) => (
        <Text key={line} variant="cuerpo">
          {line}
        </Text>
      ))}
    </View>
  );
}

/** Mi plan's width on an upright tablet, in the middle; on its side it takes the whole page. */
export function useMiPlanWidth(): 520 | undefined {
  const { height, width } = useWindowDimensions();
  return useWideScreen() && width <= height ? 520 : undefined;
}

/** What the back control and the screen leave under themselves. */
const underHeader = 16;

/**
 * Mi plan's page: the back control over one column, 520 pt wide in the middle
 * of an upright tablet; on its side, `main` and `more` stand in two columns.
 */
export function MiPlanPage({
  main,
  more,
  notice,
  onBack,
  refreshControl,
  top,
}: {
  main: ReactNode;
  more?: ReactNode;
  /** What stands over the screen: a brief notice. */
  notice?: ReactNode;
  onBack: () => void;
  refreshControl?: ReactElement<RefreshControlProps>;
  /** How far the page starts under the back control, where its sheet says so. */
  top?: number;
}) {
  const wide = useWideScreen();
  const tabletWidth = useMiPlanWidth();
  const backLabel = useBackLabel();
  // One thing alone, as an error, takes the page and not half of it.
  const lying = wide && tabletWidth === undefined && more !== undefined;
  const placed =
    top === undefined
      ? undefined
      : {
          alignItems: lying ? ("flex-start" as const) : undefined,
          gap: lying ? 72 : wide ? 34 : 24,
          marginTop: top - underHeader,
        };
  return (
    <Screen style={styles.screen}>
      <ScreenTopBar
        backLabel={backLabel}
        onBack={onBack}
        // R01, R20: the way back and the title share one left edge in every state.
        tabletWidth={tabletWidth}
      />
      <FootScrollView
        testID="mi-plan-scroll"
        contentContainerStyle={[styles.content, lying && top === undefined && styles.contentLying]}
        refreshControl={refreshControl}
      >
        {/* The keys: on iOS a turned tablet kept the other arrangement's widths. */}
        {lying ? (
          <View key="columns" style={[styles.columns, placed]} testID="mi-plan-columns">
            <View style={styles.column} testID="mi-plan-main">
              {main}
            </View>
            <View style={styles.column} testID="mi-plan-more">
              {more}
            </View>
          </View>
        ) : (
          <View
            key="column"
            style={[wide ? styles.single : styles.stack, wide && { maxWidth: tabletWidth }, placed]}
            testID="mi-plan-column"
          >
            {main}
            {more}
          </View>
        )}
      </FootScrollView>
      {notice}
    </Screen>
  );
}

const styles = StyleSheet.create({
  column: { flex: 1, gap: spacing.md, minWidth: 0 },
  columns: { alignItems: "center", flexDirection: "row", gap: 72 },
  content: { paddingBottom: spacing.xl },
  contentLying: { flexGrow: 1, justifyContent: "center" },
  head: { gap: 5 },
  screen: { gap: spacing.xs },
  single: {
    alignSelf: "center",
    gap: spacing.md,
    marginTop: spacing.xxl,
    width: "100%",
  },
  stack: { gap: spacing.smLg },
});

import {
  FootScrollView,
  type GroundBranch,
  Screen,
  ScreenTopBar,
  spacing,
  Text,
  useWideScreen,
} from "@pilates/mobile-core";
import type { ReactElement, ReactNode } from "react";
import { type RefreshControlProps, StyleSheet, useWindowDimensions, View } from "react-native";

import { balancedText } from "../home/balanced-text";
import { useBackLabel } from "../ui/back-label";

/** «MI PLAN · ACTIVO», the Plan's name and its day, in the middle (follow-up 361). */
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
  const wide = useWideScreen();
  return (
    <View style={styles.head} testID="subscription-hero">
      {eyebrow ? (
        <Text style={styles.centred} tone="onRose" variant="etiqueta">
          {state === null ? "Mi plan" : `Mi plan · ${state}`}
        </Text>
      ) : null}
      {title === undefined ? null : (
        <Text
          accessibilityLabel={title}
          accessibilityRole="header"
          style={styles.centred}
          variant={wide ? "titulo-46" : "titulo-pagina"}
        >
          {balancedText(title)}
        </Text>
      )}
      {lines.map((line) => (
        <Text
          accessibilityLabel={line}
          key={line}
          style={styles.centred}
          variant={wide ? "cuerpo-18" : "cuerpo-grande"}
        >
          {balancedText(line)}
        </Text>
      ))}
    </View>
  );
}

/** What the back control and the screen leave under themselves. */
const underHeader = 16;

/**
 * Mi plan's page: the back control over one column, 520 pt wide in the middle
 * of an upright tablet; on its side, `main` and `more` stand in two columns.
 */
export function MiPlanPage({
  branch,
  main,
  more,
  notice,
  onBack,
  refreshControl,
  top,
}: {
  /** The ground's branch, where the page draws one. */
  branch?: GroundBranch;
  main: ReactNode;
  more?: ReactNode;
  /** What stands over the screen: a brief notice. */
  notice?: ReactNode;
  onBack: () => void;
  refreshControl?: ReactElement<RefreshControlProps>;
  /** How far the page starts under the back control, where its sheet says so. */
  top?: number;
}) {
  const { height, width } = useWindowDimensions();
  const wide = useWideScreen();
  const backLabel = useBackLabel();
  const lying = wide && width > height;
  const placed =
    top === undefined
      ? undefined
      : {
          alignItems: lying ? ("flex-start" as const) : undefined,
          gap: lying ? 72 : wide ? 34 : 24,
          marginTop: top - underHeader,
        };
  return (
    <Screen branch={branch} decoration={branch ? "rama" : undefined} style={styles.screen}>
      <ScreenTopBar backLabel={backLabel} onBack={onBack} />
      <FootScrollView
        testID="mi-plan-scroll"
        contentContainerStyle={[styles.content, lying && top === undefined && styles.contentLying]}
        refreshControl={refreshControl}
      >
        {lying ? (
          <View style={[styles.columns, placed]} testID="mi-plan-columns">
            <View style={styles.column} testID="mi-plan-main">
              {main}
            </View>
            <View style={styles.column} testID="mi-plan-more">
              {more}
            </View>
          </View>
        ) : (
          <View style={[wide ? styles.single : styles.stack, placed]} testID="mi-plan-column">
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
  centred: { textAlign: "center" },
  column: { flex: 1, gap: spacing.md, minWidth: 0 },
  columns: { alignItems: "center", flexDirection: "row", gap: 72, paddingHorizontal: 40 },
  content: { paddingBottom: spacing.xl },
  contentLying: { flexGrow: 1, justifyContent: "center" },
  head: { alignItems: "center", gap: 5 },
  screen: { gap: spacing.xs },
  single: {
    alignSelf: "center",
    gap: spacing.md,
    marginTop: spacing.xxl,
    maxWidth: 520,
    width: "100%",
  },
  stack: { gap: spacing.smLg },
});

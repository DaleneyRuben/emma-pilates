import {
  ClientFace,
  colors,
  Glyph,
  NoticeRow,
  Screen,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { type ComponentProps, createContext, type ReactNode, useContext } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { useInClientPanel } from "../assistant/assistant-workspace";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { RowCard } from "../ui/card-pieces";
import { FootColumn } from "../ui/foot-column";
import { useIsTablet } from "../ui/use-is-tablet";
import type { EffectRow } from "./health-pause-copy";

/** Who is paused and the lines about her days, on the rose card (E-C19, E-D09). */
export function PauseHero({
  lines,
  name,
  photo,
  testID,
}: {
  lines: readonly string[];
  name: string;
  photo: { imageAssetId: string } | null;
  testID?: string;
}) {
  const fetcher = useStaffFetcher();
  const tablet = useIsTablet();
  return (
    <View style={[styles.hero, tablet && styles.heroTablet]} testID={testID}>
      <View style={styles.identity}>
        <ClientFace fetcher={fetcher} name={name} onEmphasis photo={photo} size={40} />
        <Text style={styles.name} tone="onRose" variant="cifra">
          {name}
        </Text>
      </View>
      {lines.map((line) => (
        <Text key={line} tone="onRose" variant="compacto">
          {line}
        </Text>
      ))}
    </View>
  );
}

/** «Qué va a pasar» (E-C19 to E-C23): each thing on its disc, its quiet lines whole. */
export function EffectList({ rows }: { rows: readonly EffectRow[] }) {
  return (
    <RowCard testID="health-pause-effects">
      {rows.map((row) => (
        <EffectLine key={row.title} row={row} />
      ))}
    </RowCard>
  );
}

export function EffectLine({
  row: { details, icon, title },
  style,
}: {
  row: EffectRow;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      accessibilityLabel={[title, ...details].join(". ")}
      accessible
      style={[styles.effect, details.length > 2 && styles.effectLong, style]}
    >
      <View style={styles.disc}>
        <Glyph color={colors.text} name={icon} size={20} strokeWidth={1.7} />
      </View>
      <View style={styles.words}>
        <Text variant="titulo-fila">{title}</Text>
        {details.map((detail, index) => (
          <Text key={`${index}-${detail}`} variant="secundario">
            {detail}
          </Text>
        ))}
      </View>
    </View>
  );
}

EffectLine.rowLine = 40 + spacing.smLg;

/** Why something was refused, right over the button it is about (E-C19e, E-C22g). */
export function PauseError({ children }: { children: string | null }) {
  if (children === null) return null;
  return <NoticeRow bordered danger message={children} testID="health-pause-error" />;
}

const BesideListContext = createContext(false);
/** Set around the steps drawn beside the Pausas list, which keep their way back. */
export const BesideList = BesideListContext.Provider;
export const useBesideList = () => useContext(BesideListContext);

/** A step drawn beside the search or the list, which it shares the screen with. */
const useBeside = () => [useInClientPanel(), useBesideList()].includes(true);

/** A step's header: alone on a tablet it starts where the step's column does (R01). */
export function PauseBackBar(props: Omit<ComponentProps<typeof BackBar>, "column">) {
  return <BackBar {...props} column={!useBeside()} />;
}

/**
 * A step of the pause: it fills the panel beside the search or the list
 * (E-C18T, E-D45T); alone on a tablet it keeps a phone-like column.
 */
export function PauseStep({ children, overlay }: { children: ReactNode; overlay?: ReactNode }) {
  const tablet = useIsTablet();
  const beside = useBeside();
  return (
    <Screen style={styles.screen}>
      <FootColumn style={[styles.column, tablet && !beside && styles.alone]}>{children}</FootColumn>
      {overlay}
    </Screen>
  );
}

export const pauseActions = StyleSheet.create({
  block: { gap: spacing.sm, marginTop: spacing.xs },
});

const styles = StyleSheet.create({
  alone: { maxWidth: 560 },
  column: { alignSelf: "center", flex: 1, width: "100%" },
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  effect: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 64,
    paddingVertical: spacing.md,
  },
  effectLong: { alignItems: "flex-start" },
  hero: {
    ...surfaces.emphasis,
    gap: spacing.smd,
    paddingBottom: spacing.xlSm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lgXl,
  },
  // E-D09T.
  heroTablet: { paddingBottom: 22, paddingHorizontal: 22, paddingTop: spacing.xlSm },
  // 12 pt to the first line, 6 between the lines.
  identity: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.smd,
  },
  name: { flex: 1 },
  screen: { paddingHorizontal: spacing.lg },
  words: { flex: 1, gap: 1 },
});

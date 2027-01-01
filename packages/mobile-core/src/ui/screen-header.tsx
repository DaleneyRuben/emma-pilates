import { type ReactNode, useContext, useEffect, useEffectEvent, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Polyline } from "react-native-svg";

import { useInDetailPanel } from "./detail-panel-context";
import { StatePill } from "./exception-pill";
import { LineIcon } from "./line-icon";
import { ScreenFrameContext } from "./screen";
import {
  type TabletColumnWidth,
  tabletPageMargin,
  useIsTablet,
  useWideScreen,
} from "./tablet-layout";
import { Text } from "./text";
import { colors, radii, shadows, spacing } from "./tokens";
import { useTitleLine } from "./title-line";
import type { TextVariant } from "./type-scale";

type Bleed = { left: number; top: number };

/**
 * How far the band reaches past its natural place to meet the screen's top
 * and side edges. It starts from the screen's padding and safe area, then
 * measures itself against the screen, which also covers a scroll view's own
 * padding. The top only ever grows: the safe area lands a frame after the
 * first layout, and a later layout may come mid-scroll.
 */
function useBandBleed() {
  const frame = useContext(ScreenFrameContext);
  const band = useRef<View>(null);
  const [measured, setMeasured] = useState<Bleed>({ left: 0, top: 0 });
  const bleed: Bleed = {
    left: Math.max(frame?.left ?? 0, measured.left),
    top: Math.max(frame?.top ?? 0, measured.top),
  };

  const measure = () => {
    const screen = frame?.ref.current;
    if (!screen || !band.current) return;
    band.current.measureLayout(
      screen,
      (x, y) => {
        // Where the band would sit without its bleed, as measured now.
        const naturalLeft = x + bleed.left;
        const naturalTop = y + bleed.top;
        setMeasured((current) => {
          const left = Math.abs(naturalLeft - current.left) < 0.5 ? current.left : naturalLeft;
          const top = naturalTop > current.top + 0.5 ? naturalTop : current.top;
          return left === current.left && top === current.top ? current : { left, top };
        });
      },
      () => undefined,
    );
  };

  // A turned screen moves a centred column without changing the band's size.
  const turns = frame?.turns ?? 0;
  const remeasure = useEffectEvent(measure);
  useEffect(() => {
    if (turns > 0) remeasure();
  }, [turns]);

  return { band, bleed: frame === null ? null : bleed, onLayout: measure };
}

/**
 * Every screen's header in both apps (redesign, option 3, rule 1): the
 * title top left on the ground, in the same place on every screen. A detail
 * screen adds the back control on its own row above the title: a white disc
 * and the previous screen's name (`backLabel`). A tab's root screen omits
 * `onBack`. Phone and tablet draw it alike (lote 6). Title `titulo-pagina`,
 * eyebrow `etiqueta` on a white capsule, subtitle `cuerpo`.
 */
export function ScreenHeader({
  action,
  actionBesideTitle = false,
  backLabel,
  children,
  eyebrow,
  eyebrowBare = false,
  eyebrowPlain = false,
  eyebrowTag = false,
  onBack: givenBack,
  subtitle,
  tabletWidth,
  testID = "screen-header",
  title,
  titleAccessory,
  titleLabel,
  titleVariant,
}: {
  /** A control at the end of the back button's row, such as «Marcar leídas». */
  action?: ReactNode;
  /** On a tablet, the action at the end of the title's line even under a back control (19T). */
  actionBesideTitle?: boolean;
  /** The previous screen's name, written beside the back disc («Perfil»). */
  backLabel?: string;
  /** More of the band under the title: a branch picker, tabs, a day strip. */
  children?: ReactNode;
  /** An uppercase capsule above the title, such as «Instructora · Jueves 19». */
  eyebrow?: string;
  /** The eyebrow's `etiqueta` small caps without the capsule, as Pagar sueldo's (E-D32a). */
  eyebrowBare?: boolean;
  /** The eyebrow as plain `compacto-600` text, as Inicio's date (C02). */
  eyebrowPlain?: boolean;
  /** The eyebrow as a small tag, at the end of the back row or, beside a list, over the title (E-D04, E-D04T). */
  eyebrowTag?: boolean;
  /** @deprecated The band always reaches the screen's edges. */
  fullBleed?: boolean;
  /** @deprecated The band always pads itself. */
  inset?: boolean;
  onBack?: () => void;
  /** One line under the title, in `compacto`. */
  subtitle?: string;
  /** On a tablet, the centred width the band's content keeps, that of what is under it (02T: 720; staff 10A). */
  tabletWidth?: TabletColumnWidth;
  testID?: string;
  /** Omitted only when the screen draws its own large title right below. */
  title?: string;
  /** Sits at the end of the title's line, such as the notification bell. */
  titleAccessory?: ReactNode;
  /** What a screen reader says for the title, when it differs from it. */
  titleLabel?: string;
  /** A larger greeting than `titulo-pagina`, which grows less with the phone's text size. */
  titleVariant?: TextVariant;
}) {
  const { band, bleed, onLayout } = useBandBleed();
  // Beside its list (decision 7) a detail has no way back: the list is right there.
  const onBack = useInDetailPanel() ? undefined : givenBack;
  const { down, onLayout: onTitleLayout, ref: titleRow } = useTitleLine();
  const wide = useWideScreen();
  const tablet = useIsTablet();
  // Follow-up 289: a tablet's root screen keeps its action (the filters of
  // Reservar) at the end of the title's row; the back row is the same everywhere.
  const actionInTitle =
    wide &&
    (onBack === undefined || actionBesideTitle) &&
    action !== undefined &&
    eyebrow === undefined;
  const showRow =
    onBack !== undefined || (action !== undefined && eyebrow === undefined && !actionInTitle);
  const backButton =
    onBack === undefined ? null : (
      <Pressable
        accessibilityLabel={
          backLabel === undefined || backLabel === "Volver" ? "Volver" : `Volver a ${backLabel}`
        }
        accessibilityRole="button"
        hitSlop={spacing.xs}
        onPress={onBack}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        testID="back-bar"
      >
        <View style={styles.backDisc} testID="back-disc">
          <LineIcon color={colors.text} size={18} strokeWidth={1.7}>
            <Polyline points="15,5 8,12 15,19" />
          </LineIcon>
        </View>
        {backLabel === undefined ? null : <Text variant="compacto-600">{backLabel}</Text>}
      </Pressable>
    );
  const tag =
    eyebrowTag && eyebrow !== undefined ? (
      <StatePill style={styles.tag} testID={`${testID}-eyebrow-tag`}>
        {eyebrow}
      </StatePill>
    ) : null;
  const tagInRow = tag !== null && onBack !== undefined;
  const content = (
    <>
      {showRow ? (
        <View style={styles.row}>
          {backButton}
          {tagInRow ? <View style={styles.action}>{tag}</View> : null}
          {action === undefined || actionInTitle ? null : (
            <View style={styles.action} testID={`${testID}-action`}>
              {action}
            </View>
          )}
        </View>
      ) : null}
      {eyebrow === undefined || tagInRow ? null : (
        <View style={[styles.eyebrowRow, eyebrowPlain && styles.eyebrowRowPlain]}>
          {tag !== null ? (
            tag
          ) : eyebrowPlain ? (
            <Text style={styles.eyebrowPlain} variant="compacto-600">
              {eyebrow}
            </Text>
          ) : eyebrowBare ? (
            <Text variant="etiqueta">{eyebrow}</Text>
          ) : (
            <View style={styles.capsule} testID={`${testID}-eyebrow-capsule`}>
              <Text variant="etiqueta-chica">{eyebrow}</Text>
            </View>
          )}
          {action !== undefined && !showRow ? <View style={styles.action}>{action}</View> : null}
        </View>
      )}
      {title === undefined && titleAccessory === undefined ? null : (
        <View
          onLayout={onTitleLayout}
          ref={titleRow}
          style={[
            styles.titleRow,
            down > 0 && { marginTop: down },
            actionInTitle && actionBesideTitle && styles.titleRowEnd,
          ]}
          testID={`${testID}-title-row`}
        >
          {title === undefined ? null : (
            <Text
              accessibilityLabel={titleLabel ?? title}
              accessibilityRole="header"
              maxFontSizeMultiplier={titleVariant === undefined ? undefined : 1.1}
              style={styles.title}
              variant={titleVariant ?? "titulo-pagina"}
            >
              {title}
            </Text>
          )}
          {titleAccessory}
          {actionInTitle ? <View style={styles.action}>{action}</View> : null}
        </View>
      )}
      {subtitle === undefined ? null : <Text variant="cuerpo">{subtitle}</Text>}
      {children}
    </>
  );
  return (
    <View
      onLayout={onLayout}
      ref={band}
      style={[
        styles.band,
        wide && styles.wideBand,
        bleed !== null && {
          marginHorizontal: -bleed.left,
          marginTop: -bleed.top,
          paddingTop: Math.max(bleed.top, spacing.lg),
        },
      ]}
      testID={testID}
    >
      {tablet && tabletWidth !== undefined ? (
        <View style={[styles.content, { maxWidth: tabletWidth }]} testID={`${testID}-content`}>
          {content}
        </View>
      ) : (
        content
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  action: { flexShrink: 0, marginLeft: "auto" },
  back: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 44,
    minWidth: 44,
  },
  backDisc: {
    ...shadows.disc,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  band: {
    backgroundColor: "transparent",
    gap: spacing.sm,
    marginBottom: spacing.xs,
    paddingBottom: spacing.xs,
    // Walkthrough n.º 8: one 16 pt left edge for the header, titles and cards.
    paddingHorizontal: spacing.lg,
  },
  capsule: {
    ...shadows.disc,
    alignSelf: "flex-start",
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    justifyContent: "center",
    minHeight: 26,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
  },
  // The header's own gap, kept inside a tablet's centred content.
  content: { alignSelf: "center", gap: spacing.sm, width: "100%" },
  eyebrowPlain: { flexShrink: 1 },
  eyebrowRow: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  // Inicio's date shares its row with the 44 pt bell and avatar.
  eyebrowRowPlain: { minHeight: 44 },
  pressed: { opacity: 0.6 },
  // With large type the action takes its own line, under the back control.
  row: {
    alignItems: "center",
    columnGap: spacing.sm,
    flexDirection: "row",
    flexWrap: "wrap",
    minHeight: 44,
  },
  tag: { backgroundColor: colors.secondaryTint, borderColor: colors.hairline },
  title: { flex: 1 },
  titleRow: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  titleRowEnd: { alignItems: "flex-end" },
  wideBand: { paddingHorizontal: tabletPageMargin },
});

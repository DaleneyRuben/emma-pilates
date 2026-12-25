import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { clearOfBranch } from "./ground";
import { NoticeRow } from "./notice-row";
import { ScreenHeader } from "./screen-header";
import { FootScrollView } from "./foot-scroll";
import { TabletColumn, useWideScreen } from "./tablet-layout";
import { Text } from "./text";
import { colors, shadows, spacing, surfaces } from "./tokens";

/**
 * An outcome page (Rosa Emma C11, C11b, C11c and, since walkthrough n.º 8,
 * C01k): the band holds the line icon on a white disc and the
 * `titulo-pagina` title on the screen's one 16 pt edge; the line is a white
 * card; the buttons end the page (redesign, rule 27). The caller's `Screen`
 * keeps the default edges. `testID` prefixes the disc, the icon and the footer.
 */
export function StatusLayout({
  actions,
  children,
  error,
  icon,
  note,
  result = false,
  testID = "status",
  title,
}: {
  actions: ReactNode;
  /** More white cards under the line, such as the Plan's facts. */
  children?: ReactNode;
  error?: string | null;
  icon: GlyphName;
  /** The line's card; left out when the title says it all (C01k3, C11c2). On a
   * phone's `result` page the disc goes with it. */
  note?: string;
  /**
   * Kit `resultado` (C01k): on a phone the title stands alone on the band and
   * the 56 pt rosa 100 disc opens the line's card; a tablet (01Tk) keeps a
   * 64 pt white disc on the band.
   */
  result?: boolean;
  testID?: string;
  title: string;
}) {
  const wide = useWideScreen();
  const inCard = result && !wide;
  const disc = (
    <View
      style={[
        styles.disc,
        inCard ? styles.resultDisc : styles.whiteDisc,
        result && wide && styles.wideDisc,
      ]}
      testID={`${testID}-disc`}
    >
      <Glyph
        color={colors.text}
        name={icon}
        size={28}
        strokeWidth={1.6}
        testID={`${testID}-icon-${icon}`}
      />
    </View>
  );
  return (
    <>
      <ScreenHeader>
        {inCard ? null : disc}
        <View style={inCard && clearOfBranch}>
          <Text accessibilityRole="header" variant="titulo-pagina">
            {title}
          </Text>
        </View>
      </ScreenHeader>
      <FootScrollView contentContainerStyle={styles.content} style={styles.scroll}>
        {/* 11T: the result in a centred 480 pt column. */}
        <TabletColumn gap={spacing.md} width={480}>
          {note === undefined ? null : (
            <View
              style={[styles.noteCard, inCard && [styles.resultCard, clearOfBranch]]}
              testID={`${testID}-card`}
            >
              {inCard ? disc : null}
              <Text variant="cuerpo">{note}</Text>
            </View>
          )}
          {children}
          {error === undefined || error === null ? null : <NoticeRow danger message={error} />}
          {/* Redesign C11 (rule 27): the next step ends the page. */}
          <View style={styles.actions} testID={`${testID}-actions`}>
            {actions}
          </View>
        </TabletColumn>
      </FootScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md, paddingBottom: spacing.lg },
  actions: { gap: spacing.sm, marginTop: spacing.xs },
  // Redesign C11: the icon on a 56 pt disc, white with the card shadow on the band.
  disc: {
    alignItems: "center",
    borderRadius: 28,
    height: 56,
    justifyContent: "center",
    marginTop: spacing.sm,
    width: 56,
  },
  noteCard: { ...surfaces.card, paddingVertical: spacing.mdLg },
  // Kit `resultado` (C01k): left-aligned, 18/18/20, gap 10, the disc first.
  resultCard: {
    alignItems: "flex-start",
    gap: spacing.smLg,
    paddingBottom: spacing.xlSm,
    paddingTop: spacing.lgXl,
  },
  resultDisc: { backgroundColor: colors.secondaryTint, marginTop: 0 },
  whiteDisc: { ...shadows.card, backgroundColor: colors.card },
  // 01Tk: the band's white disc is 64 pt on a tablet.
  wideDisc: { borderRadius: 32, height: 64, width: 64 },
  scroll: { flex: 1 },
});

import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { NoticeRow } from "./notice-row";
import { ScreenHeader } from "./screen-header";
import { FootScrollView } from "./foot-scroll";
import { TabletColumn } from "./tablet-layout";
import { Text } from "./text";
import { colors, shadows, spacing, surfaces } from "./tokens";

/**
 * A payment's outcome page (Rosa Emma C11, C11b, C11c): the band holds the line icon on a white disc and the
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
  testID = "status",
  title,
}: {
  actions: ReactNode;
  /** More white cards under the line, such as the Plan's facts. */
  children?: ReactNode;
  error?: string | null;
  icon: GlyphName;
  /** The line's card; left out when the title says it all (C11c2). */
  note?: string;
  testID?: string;
  title: string;
}) {
  return (
    <>
      <ScreenHeader tabletWidth={480}>
        <View style={styles.disc} testID={`${testID}-disc`}>
          <Glyph
            color={colors.text}
            name={icon}
            size={28}
            strokeWidth={1.6}
            testID={`${testID}-icon-${icon}`}
          />
        </View>
        <Text accessibilityRole="header" variant="titulo-pagina">
          {title}
        </Text>
      </ScreenHeader>
      <FootScrollView contentContainerStyle={styles.content} style={styles.scroll}>
        {/* 11T: the result in a centred 480 pt column. */}
        <TabletColumn gap={spacing.md} width={480}>
          {note === undefined ? null : (
            <View style={styles.noteCard} testID={`${testID}-card`}>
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
    ...shadows.card,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 28,
    height: 56,
    justifyContent: "center",
    marginTop: spacing.sm,
    width: 56,
  },
  noteCard: { ...surfaces.card, paddingVertical: spacing.mdLg },
  scroll: { flex: 1 },
});

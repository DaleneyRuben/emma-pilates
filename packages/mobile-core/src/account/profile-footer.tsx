import { Fragment } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import { useIsTablet } from "../ui/tablet-layout";
import { Text } from "../ui/text";
import { spacing } from "../ui/tokens";
import { textVariants } from "../ui/type-scale";

export type ProfileFooterLink = { label: string; onPress: () => void; testID: string };

/**
 * Each 13 pt link's own box is 44 pt tall (hit slop past the row's bounds
 * would be clipped). The row pulls back the extra above it so the lines sit
 * 2 pt apart; the extra below stays inside the footer, at the end of Perfil.
 */
const linkReach = (44 - textVariants["enlace-secundario"].lineHeight) / 2;

/**
 * The end of Perfil in both apps (C18s, E-F24; follow-up 293): two fixed
 * lines straight on Fondo with no card, the studio and its version, then the
 * links, 16 pt under the «Cerrar sesión» card. Audit row 30 (C18, 18T): the
 * version in `secundario`, the links in `enlace-secundario` (700); a phone
 * splits them by a dot, a tablet sets them 14 pt apart with none.
 */
export function ProfileFooter({
  links,
  screenGap = spacing.md,
  version,
}: {
  links: readonly ProfileFooterLink[];
  /** The gap the screen already leaves between its cards; the footer adds the rest of the 16 pt. */
  screenGap?: number;
  version: string;
}) {
  const tablet = useIsTablet();
  const { fontScale } = useWindowDimensions();
  // With large type the links wrap, and the dot would end the first line.
  const apart = tablet || fontScale > 1.15;
  return (
    <View style={[styles.footer, { marginTop: spacing.lg - screenGap }]} testID="profile-footer">
      <Text style={styles.centered} variant="secundario">
        {`Emma Pilates Studio · versión ${version}`}
      </Text>
      <View style={[styles.links, apart && styles.linksApart]} testID="profile-footer-links">
        {links.map((link, index) => (
          <Fragment key={link.testID}>
            {index === 0 || apart ? null : (
              <Text testID="profile-footer-dot" variant="secundario">
                {" · "}
              </Text>
            )}
            <Pressable
              accessibilityRole="link"
              onPress={link.onPress}
              style={styles.link}
              testID={link.testID}
            >
              <Text variant="enlace-secundario">{link.label}</Text>
            </Pressable>
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { textAlign: "center" },
  footer: { alignItems: "center", gap: spacing.xxs, paddingVertical: spacing.xs },
  link: { justifyContent: "center", minHeight: 44 },
  // Two fixed lines; at the largest text sizes the links may break between
  // them, never inside one.
  links: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginTop: -linkReach,
  },
  linksApart: { columnGap: 14 },
});

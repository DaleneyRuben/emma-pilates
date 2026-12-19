import type { ReactNode } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { Chevron } from "./chevron";
import { Glyph, type GlyphName } from "./glyph";
import { Text } from "./text";
import { colors, spacing, surfaces } from "./tokens";

export type MainCardFigure = {
  /** Distance from the card's foot (kit 54; 50 on a compact card). */
  bottom?: number;
  /** Distance past the card's right edge (kit -46). */
  right?: number;
  source: number;
  width: number;
};

export type MainCardProps = {
  /** Content under the lines, such as a sentence or a button. */
  children?: ReactNode;
  /** A shorter card where the drawing would leave a tall gap (C02p). */
  compact?: boolean;
  /** Keeps the empty 44 pt foot row 4 pt under the lines with no label or link (C02f). */
  emptyFooter?: boolean;
  eyebrow?: string;
  figure?: MainCardFigure;
  /** A line with no icon is plain text, as «Terminó a las 08:50» (E-I14). */
  lines?: readonly { icon?: GlyphName; text: string }[];
  /** The link bottom right; `accessibilityLabel` names more than its words when it opens a whole item. */
  link?: { accessibilityLabel?: string; label: string; onPress: () => void; testID?: string };
  pill?: string;
  /** A white tag above the title, as «Falta tomar asistencia» (round 4, E-I14). */
  tag?: string;
  testID?: string;
  /** The text column's width, so a long title wraps before the drawing (kit `textW`). */
  textWidth?: number;
  title: string;
  /** The title starts with the class's hour (344e, 344j): Crimson 28, read first. */
  titleIsHour?: boolean;
};

// The drawing's aspect: the `_w` files are about 2 : 1 or square; height follows width.
const figureHeight = (width: number) => width * 0.6;

/**
 * The screen's one main card (1.7.0, 344j/344n): flat Rosa empolvado, rosa
 * cacao text, links and tags with no white pieces, the class drawing on the right that
 * fades out before the text (rule 13), a white label bottom left and a link
 * with a chevron bottom right.
 */
export function MainCard({
  children,
  compact = false,
  emptyFooter = false,
  eyebrow,
  figure,
  lines = [],
  link,
  pill,
  tag,
  testID,
  textWidth = 230,
  title,
  titleIsHour = false,
}: MainCardProps) {
  const footer = emptyFooter || pill !== undefined || link !== undefined;
  return (
    <View style={styles.card} testID={testID}>
      {figure === undefined ? null : (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={[
            styles.figure,
            {
              bottom: figure.bottom ?? (compact ? 50 : 54),
              height: figureHeight(figure.width),
              right: figure.right ?? -46,
              width: figure.width,
            },
          ]}
          testID={testID === undefined ? undefined : `${testID}-figure`}
        >
          <Image
            resizeMode="contain"
            source={figure.source}
            style={[styles.figureImage, { tintColor: colors.onEmphasis }]}
          />
          {/* The drawing fades out towards the text, so it never crosses it. */}
          <View style={styles.figureFade} />
        </View>
      )}
      <View style={[styles.texts, { maxWidth: textWidth }]}>
        {eyebrow === undefined ? null : (
          <Text tone="onRose" variant="etiqueta">
            {eyebrow}
          </Text>
        )}
        {tag === undefined ? null : (
          <Text
            testID={testID === undefined ? "main-card-tag" : `${testID}-tag`}
            tone="onRose"
            variant="etiqueta"
          >
            {tag}
          </Text>
        )}
        <Text tone="onRose" variant={titleIsHour ? "hora-tarjeta" : "titulo-seccion"}>
          {title}
        </Text>
        {lines.map((line) => (
          <View key={line.text} style={styles.line}>
            {line.icon === undefined ? null : (
              <Glyph color={colors.onEmphasis} name={line.icon} size={16} strokeWidth={1.7} />
            )}
            <Text tone="onRose" variant="compacto">
              {line.text}
            </Text>
          </View>
        ))}
      </View>
      {children}
      {footer ? (
        <View
          style={[
            styles.footer,
            {
              marginTop:
                compact || (pill === undefined && link === undefined)
                  ? spacing.xs
                  : figure === undefined
                    ? spacing.smd
                    : 30,
            },
          ]}
          testID={testID === undefined ? undefined : `${testID}-footer`}
        >
          {pill === undefined ? (
            <View />
          ) : (
            <View style={styles.pill} testID={testID === undefined ? undefined : `${testID}-pill`}>
              <Text tone="onRose" variant="etiqueta">
                {pill}
              </Text>
            </View>
          )}
          {link === undefined ? null : (
            <Pressable
              accessibilityLabel={link.accessibilityLabel ?? link.label}
              accessibilityRole="link"
              hitSlop={spacing.xs}
              onPress={link.onPress}
              style={({ pressed }) => [styles.link, pressed && styles.pressed]}
              testID={link.testID}
            >
              <Text tone="onRose" variant="boton-chico">
                {link.label}
              </Text>
              <Chevron size={16} strokeWidth={1.7} tone="onRose" />
            </Pressable>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...surfaces.emphasis,
    gap: spacing.smd,
    overflow: "hidden",
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.xlSm,
  },
  figure: { opacity: 0.9, position: "absolute" },
  figureFade: {
    bottom: 0,
    // The card's own Rosa empolvado, so the drawing fades out before the text.
    experimental_backgroundImage:
      "linear-gradient(to right, rgba(218, 189, 184, 1) 0%, rgba(218, 189, 184, 0) 40%)",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  figureImage: { height: "100%", width: "100%" },
  footer: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    minHeight: 44,
  },
  line: { alignItems: "center", flexDirection: "row", gap: spacing.smd },
  link: { alignItems: "center", flexDirection: "row", gap: spacing.xxs, minHeight: 44 },
  pill: { justifyContent: "center", minHeight: 24 },
  pressed: { opacity: 0.7 },
  texts: { gap: spacing.smd },
});

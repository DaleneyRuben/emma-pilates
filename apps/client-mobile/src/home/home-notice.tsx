import {
  type GlyphName,
  MainCard,
  OutlinedButton,
  PrimaryButton,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { useContext } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { HomeFullWidth } from "./home-width";
import { promotionCardMaxWidth } from "./promotion-image";

type Action = {
  busy?: boolean;
  icon?: GlyphName;
  label: string;
  onPress: () => void;
  testID: string;
};

/**
 * Inicio's notice on top (redesign C02c, C02d, C02g; lote 2 decision): the
 * screen's main card with its eyebrow, title and sentences, the amount as the
 * white label and a link; a button the code puts inside the card is the
 * screen's one solid button, under the card.
 */
export function HomeNotice({
  action,
  corner,
  eyebrow,
  lines,
  link,
  onPress,
  second,
  testID,
  title,
}: {
  action?: Action;
  /** A short fact, such as the amount: the card's white label. */
  corner?: string;
  eyebrow: string;
  lines: readonly string[];
  link?: Action;
  /** The whole block opens this, like its link. */
  onPress?: () => void;
  /** An outlined button under the solid one (I2-inicio-falta). */
  second?: Action;
  testID: string;
  title: string;
}) {
  const fullWidth = useContext(HomeFullWidth);
  const card = (
    <MainCard
      eyebrow={eyebrow}
      link={link}
      pill={corner}
      testID={testID}
      textWidth={318}
      title={title}
    >
      {lines.map((line) => (
        <Text key={line} tone="onRose" variant="compacto">
          {line}
        </Text>
      ))}
    </MainCard>
  );
  return (
    <View style={[styles.stack, !fullWidth && styles.capped]} testID="home-notice">
      {onPress === undefined ? (
        card
      ) : (
        // Screen readers reach the card's own link, so its text is not read twice.
        <Pressable accessible={false} onPress={onPress}>
          {card}
        </Pressable>
      )}
      {action === undefined ? null : (
        <PrimaryButton
          busy={action.busy}
          icon={action.icon}
          // The busy state names what it is doing (C02d3).
          label={action.busy ? "Preparando…" : action.label}
          onPress={action.onPress}
          testID={action.testID}
        />
      )}
      {second === undefined ? null : (
        <OutlinedButton label={second.label} onPress={second.onPress} testID={second.testID} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // On a tablet it lines up with Inicio's button and plan row, from the left.
  capped: { maxWidth: promotionCardMaxWidth },
  stack: { alignSelf: "flex-start", gap: spacing.md, width: "100%" },
});

import { illustrations, MainCard, PrimaryButton, spacing } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { ShortcutRow, ShortcutRows, ShortcutSection } from "../home/home-shortcuts";
import { promotionCardMaxWidth } from "../home/promotion-image";
import { askLabel, seeWhatsComing } from "./coming-soon";

/**
 * Inicio's main card while no Plan is visible (follow-up 338b, C02m): «Muy
 * pronto» and «Ver lo que viene», then «Avísame» as the one solid button.
 * Once she asked, the card says «Te avisaremos» and the button is gone (C02m2).
 */
export function ComingSoonHomeCard({
  asked,
  busy = false,
  onAsk,
  onSeeWhatsComing,
}: {
  asked: boolean;
  busy?: boolean;
  onAsk?: () => void;
  onSeeWhatsComing: () => void;
}) {
  return (
    <View style={styles.capped}>
      <MainCard
        compact
        eyebrow="Muy pronto"
        figure={{ bottom: 50, right: -44, source: illustrations.sideWhite, width: 170 }}
        link={{ label: seeWhatsComing, onPress: onSeeWhatsComing }}
        pill={asked ? "Te avisaremos" : undefined}
        testID="home-coming-soon-card"
        textWidth={214}
        title="Abrimos Emma Pilates Studio"
      />
      {asked || onAsk === undefined ? null : (
        <PrimaryButton busy={busy} label={askLabel} onPress={onAsk} testID="home-coming-soon-ask" />
      )}
    </View>
  );
}

/** C02m's shortcuts: the studio and its rules, as nothing can be booked yet. */
export function ComingSoonShortcuts({
  onRules,
  onStudio,
}: {
  onRules: () => void;
  onStudio: () => void;
}) {
  return (
    <ShortcutSection>
      <ShortcutRows>
        <ShortcutRow icon="pin" label="El estudio" onPress={onStudio} />
        <ShortcutRow icon="info" label="Cómo funciona el estudio" onPress={onRules} />
      </ShortcutRows>
    </ShortcutSection>
  );
}

const styles = StyleSheet.create({
  // As C02b: on a tablet the card and its button line up at the left, 720 at most.
  capped: {
    alignSelf: "flex-start",
    gap: spacing.md,
    maxWidth: promotionCardMaxWidth,
    width: "100%",
  },
});

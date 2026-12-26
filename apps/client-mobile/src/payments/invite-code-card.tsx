import {
  EditReferralCode,
  PrimaryButton,
  ReferralCodeWaitLine,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import type { InviteLayout } from "./invite-layout";

/** The longest code that stands whole beside «Editar» in the large size; the others take the smaller one. */
const longestLargeCode = { narrow: 10, regular: 12 };

type InviteCodeCardProps = {
  /** False until she has a paid Plan (C16h): the button asks for one instead. */
  active: boolean;
  code: string;
  fetcher: typeof fetch;
  layout: InviteLayout;
  onChanged: () => void;
  onPurchase: () => void;
  onShare: () => void;
};

/** «Tu código» with «Editar» on its right, and the screen's button under them. */
export function InviteCodeCard({
  active,
  code,
  fetcher,
  layout,
  onChanged,
  onPurchase,
  onShare,
}: InviteCodeCardProps) {
  const { largeType, narrow } = layout;
  const long = code.length > longestLargeCode[narrow ? "narrow" : "regular"];
  return (
    <View style={styles.block}>
      <View style={[styles.row, largeType && styles.stacked]} testID="referral-code-card">
        <View style={largeType ? undefined : styles.words}>
          <Text variant="compacto">Tu código</Text>
          <Text
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            numberOfLines={1}
            selectable
            tone="onRose"
            variant={long ? "codigo-largo" : "codigo"}
          >
            {code}
          </Text>
          {active ? (
            <ReferralCodeWaitLine fetcher={fetcher} />
          ) : (
            <Text variant="compacto">Se activa cuando compres un plan.</Text>
          )}
        </View>
        {active ? <EditReferralCode fetcher={fetcher} look="word" onChanged={onChanged} /> : null}
      </View>
      {active ? (
        <PrimaryButton
          icon="share"
          label="Compartir tu código"
          onPress={onShare}
          size={narrow ? "regular" : "large"}
        />
      ) : (
        <PrimaryButton
          label="Comprar un plan"
          onPress={onPurchase}
          size={narrow ? "regular" : "large"}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 14 },
  row: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  stacked: { alignItems: "stretch", flexDirection: "column", gap: 0 },
  words: { flex: 1, gap: 2 },
});

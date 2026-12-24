import {
  colors,
  EditReferralCode,
  Glyph,
  PrimaryButton,
  ReferralCodeWaitLine,
  spacing,
  Text,
} from "@pilates/mobile-core";
import * as Clipboard from "expo-clipboard";
import { Pressable, StyleSheet, View } from "react-native";

import type { InviteLayout } from "./invite-layout";

/** From nine letters, or in large type, the code takes a row of its own. */
const longestInlineCode = 8;

function codeVariant(code: string, narrow: boolean) {
  if (code.length > 14) return "codigo-21" as const;
  if (code.length > longestInlineCode) return "codigo-26" as const;
  return narrow ? ("codigo-24" as const) : ("codigo-tarjeta" as const);
}

type InviteCodeCardProps = {
  /** False until she has a paid Plan (C16h): the card asks for one instead. */
  active: boolean;
  code: string;
  fetcher: typeof fetch;
  layout: InviteLayout;
  onChanged: () => void;
  onCopied: () => void;
  onPurchase: () => void;
  onShare: () => void;
};

/** Her code with «Copiar» and «Editar» on one white card, and the screen's button under it. */
export function InviteCodeCard({
  active,
  code,
  fetcher,
  layout,
  onChanged,
  onCopied,
  onPurchase,
  onShare,
}: InviteCodeCardProps) {
  const { narrow } = layout;
  const stacked = layout.largeType || code.length > longestInlineCode;
  const copy = async () => {
    await Clipboard.setStringAsync(code);
    onCopied();
  };
  const actions = (
    <View style={[styles.actions, narrow && styles.actionsNarrow, stacked && styles.actionsBelow]}>
      <Pressable
        accessibilityLabel="Copiar código"
        accessibilityRole="button"
        hitSlop={spacing.xs}
        onPress={() => void copy()}
        style={({ pressed }) => [styles.copy, pressed && styles.pressed]}
      >
        <Glyph color={colors.onEmphasis} name="copy" size={18} strokeWidth={1.7} />
        <Text tone="onRose" variant="enlace">
          Copiar
        </Text>
      </Pressable>
      <EditReferralCode fetcher={fetcher} look="icon" onChanged={onChanged} />
    </View>
  );
  const note = (
    <Text
      accessibilityLabel="Se activa cuando compres un plan."
      style={stacked ? styles.noteBelow : styles.note}
      variant="compacto"
    >
      {stacked ? "Se activa cuando compres un plan." : "Se activa cuando\ncompres un plan."}
    </Text>
  );
  return (
    <View style={narrow ? styles.blockNarrow : styles.block}>
      <View
        style={[styles.card, narrow && styles.cardNarrow, stacked && styles.cardStacked]}
        testID="referral-code-card"
      >
        <Text
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          numberOfLines={1}
          selectable
          style={stacked ? styles.codeStacked : styles.code}
          tone="onRose"
          variant={codeVariant(code, narrow)}
        >
          {code}
        </Text>
        {active ? actions : note}
      </View>
      {active ? <ReferralCodeWaitLine fetcher={fetcher} style={styles.wait} /> : null}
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
  actions: { alignItems: "center", flexDirection: "row", flexShrink: 0, gap: 18 },
  actionsBelow: { gap: spacing.xxl, justifyContent: "center" },
  actionsNarrow: { gap: spacing.md },
  block: { gap: 10 },
  blockNarrow: { gap: spacing.sm },
  card: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.medio,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 58,
    paddingLeft: 20,
    paddingRight: 16,
  },
  cardNarrow: { minHeight: 52, paddingLeft: 14, paddingRight: 12 },
  cardStacked: {
    alignItems: "stretch",
    flexDirection: "column",
    gap: 0,
    paddingBottom: 2,
    paddingLeft: 16,
    paddingRight: 16,
    paddingTop: 12,
  },
  code: { flexShrink: 1 },
  codeStacked: { textAlign: "center" },
  copy: { alignItems: "center", flexDirection: "row", gap: 6, minHeight: 44 },
  note: { textAlign: "right" },
  noteBelow: { paddingBottom: 10, paddingTop: spacing.xs, textAlign: "center" },
  pressed: { opacity: 0.7 },
  wait: { marginBottom: 2, textAlign: "center" },
});

import * as Clipboard from "expo-clipboard";
import { Pressable, StyleSheet, View } from "react-native";

import { Glyph } from "../ui/glyph";
import { PrimaryButton } from "../ui/primary-button";
import { Text } from "../ui/text";
import { colors, spacing, surfaces } from "../ui/tokens";
import { EditReferralCode } from "./own-referral-code";

/** 344p: the code's size by its length (34 up to 16 characters, 30 up to 18, then 28). */
export function referralCodeVariant(code: string) {
  if (code.length <= 16) return "codigo-34" as const;
  if (code.length <= 18) return "codigo-30" as const;
  return "codigo-28" as const;
}

/**
 * «Invita a una amiga» (C16) and the Staff «Tu código de referido» (E-F13),
 * in the 1.7.0 look (344p): the code alone on its row in Crimson Pro, a
 * «Copiar» link bottom left and «Editar código ›» bottom right, and
 * «Compartir tu código» as the solid button 12 pt under the card. Both apps
 * draw it as the rose main card (`emphasis`). A long code shrinks to fit one
 * line and never breaks mid-word (walkthrough n.º 27, E-F21).
 */
export function ShareableReferralCodeCard({
  invitees = "amigas",
  code,
  emphasis = false,
  fetcher,
  onChanged,
  onCopied,
  onShare,
}: {
  code: string;
  emphasis?: boolean;
  fetcher: typeof fetch;
  onChanged: () => void;
  onCopied: () => void;
  onShare: () => void;
  /** Who registers with the code, as the confirmation names them: «amigas» (clients) or «clientas» (staff, E45). */
  invitees?: "amigas" | "clientas";
}) {
  const tone = emphasis ? "onRose" : "ink";
  const copy = async () => {
    await Clipboard.setStringAsync(code);
    onCopied();
  };
  return (
    <View style={styles.block}>
      <View style={[styles.card, emphasis && styles.emphasis]} testID="referral-code-card">
        <Text tone={tone} variant="etiqueta">
          Tu código
        </Text>
        <Text
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          numberOfLines={1}
          selectable
          tone={tone}
          variant={referralCodeVariant(code)}
        >
          {code}
        </Text>
        <View style={styles.footer}>
          <Pressable
            accessibilityLabel="Copiar código"
            accessibilityRole="button"
            hitSlop={spacing.xs}
            onPress={() => void copy()}
            style={({ pressed }) => [styles.copy, pressed && styles.pressed]}
          >
            <Glyph
              color={emphasis ? colors.onEmphasis : colors.primary}
              name="copy"
              size={18}
              strokeWidth={1.7}
            />
            <Text tone={emphasis ? "onRose" : "link"} variant="enlace">
              Copiar
            </Text>
          </Pressable>
          <EditReferralCode
            fetcher={fetcher}
            invitees={invitees}
            onChanged={onChanged}
            onDark={emphasis}
          />
        </View>
      </View>
      <PrimaryButton icon="share" label="Compartir tu código" onPress={onShare} />
    </View>
  );
}

const styles = StyleSheet.create({
  // 344p: the actions sit 12 pt under the card.
  block: { gap: spacing.md },
  card: {
    ...surfaces.card,
    gap: spacing.smLg,
    paddingBottom: spacing.xs,
    paddingTop: spacing.xlSm,
  },
  copy: { alignItems: "center", flexDirection: "row", gap: spacing.smd, minHeight: 44 },
  emphasis: { ...surfaces.emphasis, paddingHorizontal: spacing.xlSm },
  // C16f2 / E-F13c: inside the 30 days the wait line takes a full line of its
  // own; wrap-reverse lifts it above «Copiar», under the code, as on the board.
  footer: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap-reverse",
    justifyContent: "space-between",
    minHeight: 44,
  },
  pressed: { opacity: 0.7 },
});

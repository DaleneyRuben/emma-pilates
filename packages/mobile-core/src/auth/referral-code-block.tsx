import type { Ref } from "react";
import { StyleSheet, View } from "react-native";

import { FormField } from "../ui/form-field";
import { Glyph } from "../ui/glyph";
import { Text } from "../ui/text";
import { colors, spacing } from "../ui/tokens";
import type { useReferralCode } from "./use-referral-code";

/**
 * The code of who told her about the studio, right under her answer
 * (follow-up 361, 12A; C01b3–C01b6): it names whose it is, or says it does
 * not exist.
 */
export function ReferralCodeBlock({
  code,
  ref,
}: {
  code: ReturnType<typeof useReferralCode>;
  ref?: Ref<View>;
}) {
  const { check } = code;
  const unknown =
    check.status === "unknown"
      ? `No encontramos el código ${check.code}. Revisa cómo lo escribiste.`
      : undefined;
  return (
    <View collapsable={false} ref={ref} style={styles.block} testID="referral-code-block">
      <FormField
        autoCapitalize="characters"
        autoCorrect={false}
        error={unknown ?? (code.refused ? "Revisa el código de referido" : undefined)}
        label={code.label}
        onBlur={() => code.setFocused(false)}
        onChangeText={code.setTyped}
        onFocus={() => code.setFocused(true)}
        optional
        value={code.typed}
      />
      {check.status === "valid" && !code.refused ? (
        <View style={styles.holder}>
          <Glyph color={colors.text} name="check" size={18} strokeWidth={1.7} />
          <Text
            style={styles.name}
            variant="compacto-600"
          >{`Código de ${check.holderFirstName}`}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: colors.secondaryTint,
    borderRadius: 24,
    gap: spacing.smd,
    padding: spacing.lg,
  },
  holder: { alignItems: "center", flexDirection: "row", gap: spacing.xs },
  name: { flexShrink: 1 },
});

import { formatMoney, type StaffPayRowDto } from "@pilates/api-contracts";
import {
  colors,
  EmphasisCard,
  Glyph,
  radii,
  spacing,
  Text,
  useHeroTone,
} from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { RowCard } from "../../ui/card-pieces";
import { salaryReason } from "./salary-format";

/**
 * E-D32's QR thumbnail (decision 5.2): «Ver QR», an icon with no box on the rose
 * card (344n) and a soft tile in the tablet panel, opens her QR (E-D36); a dashed tile says «Con problema» (E-D32c) or «Sin QR» (E-D32d).
 */
function QrThumbnail({ onOpen, qr }: { onOpen: () => void; qr: StaffPayRowDto["payoutQr"] }) {
  const tone = useHeroTone();
  const flagged = qr === "flagged";
  const dashed = flagged || qr === "none";
  const label = flagged ? "Con problema" : dashed ? "Sin QR" : "Ver QR";
  const onRose = tone === "onRose";
  return (
    <Pressable
      accessibilityLabel={`QR de cobro: ${label}`}
      accessibilityRole="button"
      hitSlop={spacing.sm}
      onPress={onOpen}
      style={({ pressed }) => [styles.thumbnail, pressed && styles.pressed]}
      testID="pay-salary-qr-thumbnail"
    >
      <View
        style={[
          styles.tile,
          dashed ? styles.dashed : onRose ? undefined : styles.soft,
          dashed && !onRose && styles.dashedInk,
        ]}
        testID="pay-salary-qr-tile"
      >
        <Glyph
          color={onRose ? colors.onEmphasis : colors.primary}
          name={flagged ? "alert" : "qr"}
          size={dashed ? 26 : 40}
          strokeWidth={1.7}
        />
      </View>
      {/* E-D32d: the empty tile stands alone. */}
      {qr === "none" ? null : (
        <Text tone={tone} variant="pastilla">
          {label}
        </Text>
      )}
    </Pressable>
  );
}

/**
 * E-D32: «Vas a pagar», the amount, what it pays, and her QR at the side.
 * Beside Sueldos on a tablet it is a white card with ink words (D32T, rule 19).
 */
export function PaySalaryHero({
  amount,
  onOpenQr,
  row,
}: {
  amount: number;
  onOpenQr: () => void;
  row: StaffPayRowDto;
}) {
  const tone = useHeroTone();
  return (
    <EmphasisCard testID="pay-salary-block" whiteInPanel>
      <View style={styles.hero}>
        <View style={styles.words}>
          <Text tone={tone} variant="etiqueta">
            Vas a pagar
          </Text>
          <Text tone={tone} variant="cifra-grande">
            {formatMoney(amount)}
          </Text>
          <Text tone={tone} variant="compacto">
            {salaryReason(row)}
          </Text>
        </View>
        <QrThumbnail onOpen={onOpenQr} qr={row.payoutQr} />
      </View>
    </EmphasisCard>
  );
}

/**
 * The rows right under the hero. In the tablet panel the hero ends with its
 * own line, so they share it (E-D31T, E-D32T); under the rose card they start
 * with theirs (E-D32).
 */
export function PaySalaryChanges({ children }: { children: ReactNode }) {
  return (
    <RowCard joined={useHeroTone() === "ink"} testID="pay-salary-changes">
      {children}
    </RowCard>
  );
}

const styles = StyleSheet.create({
  dashed: {
    borderColor: colors.onEmphasis,
    borderStyle: "dashed",
    borderWidth: 1.5,
  },
  dashedInk: { borderColor: colors.borderStrong },
  hero: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  pressed: { opacity: 0.7 },
  soft: { backgroundColor: colors.background, borderColor: colors.borderSoft, borderWidth: 1 },
  thumbnail: { alignItems: "center", gap: spacing.xs },
  tile: {
    alignItems: "center",
    borderRadius: radii.inset,
    height: 60,
    justifyContent: "center",
    width: 60,
  },
  words: { flex: 1, gap: spacing.smd },
});

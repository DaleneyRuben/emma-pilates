import { formatMoney } from "@pilates/api-contracts";
import { StyleSheet, View } from "react-native";

import { FormSheet } from "../ui/form-sheet";
import { PrimaryButton } from "../ui/primary-button";
import { SheetHeading } from "../ui/sheet-header";
import { Text } from "../ui/text";
import { TextButton } from "../ui/text-button";
import { colors, spacing, surfaces } from "../ui/tokens";
import type { PriceChange } from "./price-change";

function reasonLine({ listPriceCentavos, reason, shownCentavos }: PriceChange): string {
  if (reason !== "founder_places_gone") return "El precio de este plan se actualizó.";
  const percent = Math.round((1 - shownCentavos / listPriceCentavos) * 100);
  return `Ya no quedan lugares con ${percent} % de descuento.`;
}

/**
 * «El precio cambió» (owner, 2026-12-23), both apps: why, the amount she saw
 * struck through, the one she would pay, and the same button again with it.
 * «Volver», the X and a swipe down leave the screen with the new price.
 */
export function PriceChangedSheet({
  busy,
  change,
  confirmLabel,
  onClose,
  onConfirm,
  warning,
}: {
  busy: boolean;
  change: PriceChange | null;
  confirmLabel: (amount: string) => string;
  onClose: () => void;
  onConfirm: () => void;
  /** The desk's second line: «Avísale a Paula antes de cobrar.» */
  warning?: string;
}) {
  return (
    <FormSheet
      locked={busy}
      onClose={onClose}
      testID="price-changed-sheet"
      visible={change !== null}
    >
      {change === null ? null : (
        <>
          <SheetHeading>El precio cambió</SheetHeading>
          <View>
            <Text variant="cuerpo">{reasonLine(change)}</Text>
            {warning === undefined ? null : <Text variant="cuerpo">{warning}</Text>}
          </View>
          <View style={styles.amounts}>
            <View style={styles.row}>
              <Text style={styles.label} variant="titulo-fila">
                Antes
              </Text>
              <Text strike variant="titulo-fila">
                {formatMoney(change.shownCentavos)}
              </Text>
            </View>
            <View style={styles.hairline} />
            <View style={styles.row}>
              <Text style={styles.label} variant="titulo-fila">
                Ahora
              </Text>
              <Text variant="cifra">{formatMoney(change.amountDueCentavos)}</Text>
            </View>
          </View>
          <View style={styles.actions}>
            <PrimaryButton
              busy={busy}
              label={confirmLabel(formatMoney(change.amountDueCentavos))}
              onPress={onConfirm}
              testID="price-changed-confirm"
            />
            <TextButton
              disabled={busy}
              label="Volver"
              onPress={onClose}
              testID="price-changed-back"
            />
          </View>
        </>
      )}
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.xs },
  amounts: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  label: { flex: 1 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 40,
    paddingVertical: 7,
  },
});

import { colors, Glyph, spacing, SwitchTrack, Text, type InvoiceData } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

/** «NIT 78228282 · Guzman», as the payment row and its sheet name the data. */
export const invoiceLine = (data: InvoiceData) => `NIT ${data.taxId} · ${data.name}`;

/**
 * C10b (follow-up 294 §3): under the receipt, one «Factura» row with her
 * data and a switch for this payment only. Its text opens the data (C10y);
 * off after a default on says «Sin factura en este pago» (C10w); with no
 * data there is no line (C10x).
 */
export function InvoiceRow({
  invoiceData,
  onEdit,
  onToggle,
  skipped,
  wantsInvoice,
}: {
  invoiceData: InvoiceData | null;
  onEdit: () => void;
  onToggle: () => void;
  /** She turned off an invoice her setting asks for. */
  skipped: boolean;
  wantsInvoice: boolean;
}) {
  const line = skipped
    ? "Sin factura en este pago"
    : invoiceData === null
      ? null
      : invoiceLine(invoiceData);
  return (
    <View style={styles.row} testID="payment-invoice-row">
      <Pressable
        accessibilityHint="Cambiar datos de facturación"
        accessibilityLabel={line === null ? "Factura" : `Factura, ${line}`}
        accessibilityRole="button"
        onPress={onEdit}
        style={styles.edit}
      >
        <View style={styles.icon} testID="payment-invoice-icon">
          <Glyph color={colors.text} name="document" size={18} strokeWidth={1.7} />
        </View>
        <View style={styles.body}>
          <Text variant="titulo-fila">Factura</Text>
          {line === null ? null : <Text variant="secundario">{line}</Text>}
        </View>
      </Pressable>
      <Pressable
        accessibilityLabel="Factura"
        accessibilityRole="switch"
        accessibilityState={{ checked: wantsInvoice }}
        hitSlop={spacing.sm}
        onPress={onToggle}
        testID="payment-invoice-switch"
      >
        <SwitchTrack on={wantsInvoice} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xxs },
  edit: { alignItems: "center", flex: 1, flexDirection: "row", gap: spacing.md },
  // Redesign C10: the glyph on a 36 pt 100 disc, as the receipt's.
  icon: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 64,
    paddingLeft: spacing.mdLg,
    paddingRight: spacing.md,
    paddingVertical: spacing.sm,
  },
});

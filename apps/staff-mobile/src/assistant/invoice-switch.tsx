import {
  InvoiceDataFields,
  type InvoiceChoice,
  spacing,
  surfaces,
  SwitchTrack,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

/**
 * Staff pick E3 C (E-P02, E-P03): «Pide factura» as a switch on a white
 * card, with no line under it. Off, the sale goes without an invoice; on, it
 * shows the NIT or CI and the name, prefilled from her last sale (PAY-007).
 */
export function InvoiceSwitch({
  onChange,
  value,
}: {
  onChange: (choice: InvoiceChoice) => void;
  value: InvoiceChoice;
}) {
  const on = value.wantsInvoice;
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityLabel="Pide factura"
        accessibilityRole="switch"
        accessibilityState={{ checked: on }}
        onPress={() => onChange({ ...value, wantsInvoice: !on })}
        style={styles.row}
        testID="invoice-switch"
      >
        <Text style={styles.body} variant="titulo-fila">
          Pide factura
        </Text>
        <SwitchTrack on={on} />
      </Pressable>
      {on ? (
        <InvoiceDataFields
          onChange={onChange}
          prefilledNote="Datos de su última compra."
          value={value}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  card: {
    ...surfaces.card,
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
  row: { alignItems: "center", flexDirection: "row", gap: spacing.md, minHeight: 44 },
});

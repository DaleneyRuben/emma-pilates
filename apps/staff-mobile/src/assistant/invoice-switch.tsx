import {
  InvoiceDataFields,
  type InvoiceChoice,
  spacing,
  surfaces,
  SwitchTrack,
  Text,
  underCard,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

/**
 * Staff pick E3 C (E-P02, E-P03): «Pide factura» as a switch. Off, the
 * sale goes without an invoice: a row whose top line is the days' card over it
 * (344u). On, it shows the NIT or CI and the name, prefilled from her last sale
 * (PAY-007), as fields with no lines around them.
 */
export function InvoiceSwitch({
  onChange,
  underDays = true,
  value,
}: {
  onChange: (choice: InvoiceChoice) => void;
  /** Right under the days' closed card, whose border is its top line. */
  underDays?: boolean;
  value: InvoiceChoice;
}) {
  const on = value.wantsInvoice;
  return (
    <View
      style={on ? styles.fields : [styles.off, underDays && underCard]}
      testID="invoice-switch-block"
    >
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
  fields: { ...surfaces.controls, gap: spacing.md },
  off: { ...surfaces.card, paddingVertical: spacing.sm },
  row: { alignItems: "center", flexDirection: "row", gap: spacing.md, minHeight: 44 },
});

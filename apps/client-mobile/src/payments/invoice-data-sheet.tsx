import {
  ConfirmationSheet,
  InvoiceDataFields,
  invoiceDataPayload,
  invoiceIncompleteNote,
  spacing,
  SwitchRow,
  type InvoiceChoice,
  type InvoiceData,
} from "@pilates/mobile-core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

/**
 * Follow-up 294 §3: «Datos de facturación» as a sheet. From Mis facturas
 * (C17e) its switch is «Pedir factura en cada pago» and it saves; from a
 * payment (C10y, C10z) it is «Guardar para próximos pagos» and «Usar en este
 * pago». Empty fields clear the data only where no invoice is asked for.
 * Mount it only while it is open.
 */
export function InvoiceDataSheet({
  busy = false,
  confirmLabel,
  initial,
  initialSwitch,
  onConfirm,
  onDismiss,
  requireData,
  switchLabel,
  visible,
}: {
  busy?: boolean;
  confirmLabel: string;
  initial: InvoiceData | null;
  initialSwitch: boolean;
  onConfirm: (data: InvoiceData | null, switchOn: boolean) => void;
  onDismiss: () => void;
  /** Whether the data is needed whatever the switch says (a payment's sheet). */
  requireData: boolean;
  switchLabel: string;
  visible: boolean;
}) {
  // Mounted only while open, so each opening starts from what the screen holds.
  const [fields, setFields] = useState<InvoiceChoice>(choiceOf(initial));
  const [switchOn, setSwitchOn] = useState(initialSwitch);

  const empty = fields.taxId.trim() === "" && fields.name.trim() === "";
  const payload = invoiceDataPayload(fields);
  const needsData = requireData || switchOn;
  const waiting =
    (empty && needsData) || (!empty && payload === "incomplete")
      ? sheetNote(invoiceIncompleteNote(fields))
      : undefined;
  return (
    <ConfirmationSheet
      busy={busy}
      confirmDisabledReason={waiting}
      confirmLabel={confirmLabel}
      onConfirm={() => {
        if (waiting !== undefined) return;
        onConfirm(empty || payload === "incomplete" || payload === null ? null : payload, switchOn);
      }}
      onDismiss={onDismiss}
      testID="invoice-data-sheet"
      title="Datos de facturación"
      tone="primary"
      visible={visible}
    >
      <View style={styles.body}>
        <InvoiceDataFields onChange={setFields} prefilledNote="" value={fields} />
        <SwitchRow label={switchLabel} onChange={setSwitchOn} value={switchOn} />
      </View>
    </ConfirmationSheet>
  );
}

// The sheet has no invoice to close: «Completa el NIT o CI.» alone.
const sheetNote = (note: string | null) =>
  note === null ? undefined : `${note.replace(/, o cierra la factura$/, "")}.`;

const choiceOf = (data: InvoiceData | null): InvoiceChoice => ({
  name: data?.name ?? "",
  prefilled: false,
  taxId: data?.taxId ?? "",
  wantsInvoice: true,
});

const styles = StyleSheet.create({
  body: { gap: spacing.md },
});

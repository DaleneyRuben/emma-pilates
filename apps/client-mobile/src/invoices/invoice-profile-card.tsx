import {
  getGetCurrentClientInvoiceDataQueryKey,
  saveCurrentClientInvoiceData,
  useGetCurrentClientInvoiceData,
} from "@pilates/api-contracts";
import {
  colors,
  Glyph,
  InlineError,
  spacing,
  surfaces,
  Text,
  type InvoiceData,
} from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { InvoiceDataSheet } from "../payments/invoice-data-sheet";

/**
 * C17 (follow-up 294 §3): «Datos de facturación» heads Mis facturas with
 * the data she saved and «Factura en cada pago»; «Editar» opens C17e. An
 * API older than 1.3.1 says nothing saved, and the card stays out.
 */
export function InvoiceProfileCard() {
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const read = useGetCurrentClientInvoiceData({ fetcher });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  // C17h: the card says it failed, with the sheet closed (1-88); what she typed
  // waits for the next «Editar».
  const [draft, setDraft] = useState<{ data: InvoiceData | null; every: boolean } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const view = read.data?.status === 200 ? read.data.data : null;
  if (view === null || view.invoiceEveryPayment === undefined) return null;
  const saved = view.savedInvoiceData ?? null;

  const save = async (invoiceData: typeof saved, invoiceEveryPayment: boolean) => {
    setSaving(true);
    setFailure(null);
    try {
      const response = await saveCurrentClientInvoiceData(
        { invoiceData, invoiceEveryPayment },
        undefined,
        fetcher,
      );
      if (response.status !== 200) throw new Error("save_failed");
      await queryClient.invalidateQueries({ queryKey: getGetCurrentClientInvoiceDataQueryKey() });
      setDraft(null);
    } catch {
      setDraft({ data: invoiceData, every: invoiceEveryPayment });
      setFailure("No pudimos guardar tus datos. Inténtalo de nuevo.");
    } finally {
      setEditing(false);
      setSaving(false);
    }
  };

  return (
    <View style={styles.card} testID="invoice-profile-card">
      <View style={styles.row}>
        <View style={styles.disc}>
          <Glyph color={colors.text} name="document" size={18} strokeWidth={1.7} />
        </View>
        <View style={styles.text}>
          <Text variant="titulo-fila">Datos de facturación</Text>
          {saved === null ? null : (
            <Text variant="secundario">{`${saved.name} · NIT ${saved.taxId}`}</Text>
          )}
          {view.invoiceEveryPayment ? <Text variant="secundario">Factura en cada pago</Text> : null}
        </View>
        <Pressable
          accessibilityLabel="Editar"
          accessibilityRole="button"
          onPress={() => setEditing(true)}
          style={({ pressed }) => [styles.edit, pressed && styles.pressed]}
        >
          <Text variant="boton-chico">Editar</Text>
        </Pressable>
      </View>
      {failure === null ? null : <InlineError>{failure}</InlineError>}
      {editing ? (
        <InvoiceDataSheet
          busy={saving}
          confirmLabel="Guardar"
          initial={draft === null ? (saved ?? view.invoiceData ?? null) : draft.data}
          initialSwitch={draft?.every ?? view.invoiceEveryPayment}
          onConfirm={(data, every) => void save(data, every)}
          onDismiss={() => setEditing(false)}
          requireData={false}
          switchLabel="Pedir factura en cada pago"
          visible
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...surfaces.card,
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  // Redesign C17: «Editar» outlined in 600, 44 pt high, radius 12, 14 pt bold.
  edit: {
    alignItems: "center",
    borderColor: colors.text,
    borderRadius: spacing.md,
    borderWidth: 1.5,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.lg,
  },
  pressed: { opacity: 0.7 },
  row: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  text: { flex: 1, gap: spacing.xxs },
});

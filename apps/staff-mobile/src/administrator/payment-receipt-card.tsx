import {
  colors,
  FullScreenImage,
  joinedCard,
  QueryFailure,
  radii,
  RemoteImageFrame,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { firstName } from "../notifications/review-notices";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { CardLabel } from "../ui/card-pieces";
import type { createAdministratorApi } from "./administrator-api";

type AdministratorApi = ReturnType<typeof createAdministratorApi>;

/** The receipt's photo, loaded once the review names its URL. */
export function usePaymentReceipt(api: AdministratorApi, paymentId: string, url: string | null) {
  return useQuery({
    queryKey: ["payment-receipt", paymentId, url],
    queryFn: async () => {
      const loaded = await api.loadReceipt(url ?? "");
      if (loaded === null) throw new Error("The receipt could not be loaded");
      return loaded;
    },
    enabled: url !== null,
  });
}

export type PaymentReceipt = ReturnType<typeof usePaymentReceipt>;

/**
 * E-D04 «Comprobante»: right under the hero (decision 5.5), its fixed 320 pt
 * box (follow-up 325) with the skeleton until the photo fades in, «Ampliar»
 * opening it full screen (E-D04g); E-D04c with none sent yet, E-D04e when it
 * fails to load, when its full-width «Reintentar» leaves the block no lines.
 * `joined` is right under the panel's amount (E-D04T): one line between them.
 */
export function PaymentReceiptCard({
  clientName,
  hasReceipt,
  joined = false,
  receipt,
}: {
  clientName: string;
  hasReceipt: boolean;
  joined?: boolean;
  receipt: PaymentReceipt;
}) {
  const [enlarged, setEnlarged] = useState(false);
  const uri = receipt.data?.uri ?? null;
  const body = receipt.isError ? (
    <View style={styles.failedBlock}>
      <QueryFailure
        label="No pudimos mostrar el comprobante."
        onRetry={() => void receipt.refetch()}
      />
    </View>
  ) : hasReceipt ? (
    <Pressable
      accessibilityLabel="Ampliar comprobante"
      accessibilityRole="imagebutton"
      disabled={uri === null}
      onPress={() => setEnlarged(true)}
    >
      <RemoteImageFrame
        accessibilityLabel="Comprobante de transferencia"
        failureLabel="No pudimos mostrar el comprobante."
        height={320}
        onRetry={() => void receipt.refetch()}
        style={styles.receipt}
        testID="receipt-frame"
        uri={uri}
      />
    </Pressable>
  ) : (
    <Text variant="secundario">Todavía no hay comprobante.</Text>
  );
  return (
    <View
      style={[styles.card, joined && joinedCard(), receipt.isError && styles.failed]}
      testID="review-receipt-card"
    >
      <View style={styles.top}>
        <View style={styles.label}>
          <CardLabel title>Comprobante</CardLabel>
        </View>
        {uri === null ? null : (
          <Pressable
            accessibilityLabel="Ampliar"
            accessibilityRole="button"
            hitSlop={spacing.md}
            onPress={() => setEnlarged(true)}
          >
            <Text variant="enlace">Ampliar</Text>
          </Pressable>
        )}
      </View>
      {body}
      <FullScreenImage
        aspectRatio={receipt.data?.aspectRatio ?? 1}
        label="Comprobante ampliado"
        onClose={() => setEnlarged(false)}
        // E-D04g
        title={`Confirmar pago de ${firstName(clientName)} · comprobante`}
        uri={uri}
        visible={enlarged}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // E-D04e: 4 over and 2 under, not the 24 of a whole screen's failure.
  failedBlock: { marginBottom: -22, marginTop: -20 },
  card: { ...surfaces.card, gap: spacing.smLg, paddingVertical: spacing.lg },
  failed: {
    borderBottomWidth: 0,
    borderTopWidth: 0,
    marginTop: 0,
    paddingBottom: 0,
    paddingTop: 6,
  },
  label: { flex: 1 },
  // Follow-up 325 (E-D04): the receipt's 320 pt box, crema with a rosa 200 rule.
  receipt: {
    backgroundColor: colors.surface,
    borderColor: colors.borderSoft,
    borderRadius: radii.cell,
    borderWidth: 1,
  },
  top: { alignItems: "center", flexDirection: "row", gap: spacing.md },
});

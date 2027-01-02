import type { CashCloseDto } from "@pilates/api-contracts";
import {
  ConfirmationSheet,
  NoticeRow,
  PrimaryButton,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { useRecordCashClose } from "./cash-close-form";
import { CashCloseFrame } from "./cash-close-frame";

/**
 * FIX-083 (Cerrar caja pick C): a day with no cash Payments is not a problem
 * to solve. It closes in zero, unless there is cash in the drawer after all.
 * E-S08, E-S06a: the news between two lines (`titulo-fila` over a `cuerpo` note, never a
 * Lora sentence), both ways on in the white footer. Never for a blind
 * count (OQ-14 a): the screen only offers it when the count is not blind.
 */
export function CashCloseNoCash({
  branch,
  fetcher,
  lead,
  onClosed,
  onExpectedChanged,
  onHasCash,
  root,
}: {
  branch: { id: string; name: string };
  fetcher: typeof globalThis.fetch;
  /** What leads the body, such as the Branch chips. */
  lead?: ReactNode;
  onClosed: (close: CashCloseDto | null, failure: string | null) => Promise<void>;
  onExpectedChanged: () => Promise<void>;
  onHasCash: () => void;
  root: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const { failure, left, record, submitting } = useRecordCashClose(
    branch.id,
    fetcher,
    onClosed,
    onExpectedChanged,
  );
  const footer = (
    <>
      <PrimaryButton
        label="Cerrar caja sin efectivo"
        onPress={() => setConfirming(true)}
        testID="cash-close-zero"
      />
      {/* The label spans the row, centred: Android kept a stale, shorter
          width for a centred link here after «No hay efectivo» (E34 walk). */}
      <Pressable
        accessibilityLabel="Sí hay efectivo en la caja"
        accessibilityRole="button"
        hitSlop={spacing.sm}
        onPress={onHasCash}
        style={styles.secondary}
        testID="cash-close-has-cash"
      >
        <Text style={styles.secondaryLabel} variant="enlace">
          Sí hay efectivo en la caja
        </Text>
      </Pressable>
    </>
  );
  return (
    <CashCloseFrame footer={footer} root={root}>
      {lead}
      <View style={styles.card} testID="cash-close-no-cash">
        <Text accessibilityRole="header" style={styles.centered} variant="titulo-fila">
          Hoy no hubo pagos en efectivo
        </Text>
        <Text style={styles.centered} variant="cuerpo">
          Puedes cerrar la caja en cero.
        </Text>
      </View>
      {failure === null ? null : (
        <View accessibilityLabel={failure} accessibilityRole="alert">
          <NoticeRow bordered danger message={failure} />
        </View>
      )}
      <ConfirmationSheet
        busy={submitting}
        confirmLabel="Sí, cerrar caja"
        confirmTestID="cash-close-confirm"
        note={`Cerrarás la caja de ${branch.name} en Bs 0,00. No se puede deshacer.`}
        onConfirm={() =>
          void record(0, 0, null).then(() => {
            setConfirming(false);
          })
        }
        onDismiss={() => setConfirming(false)}
        onDismissed={left}
        testID="cash-close-confirmation"
        title="¿Cerrar la caja de hoy?"
        tone="primary"
        visible={confirming}
      />
    </CashCloseFrame>
  );
}

const styles = StyleSheet.create({
  card: {
    ...surfaces.card,
    alignItems: "center",
    gap: spacing.smLg,
    paddingVertical: spacing.xl,
  },
  centered: { textAlign: "center" },
  secondary: { alignSelf: "stretch", justifyContent: "center", minHeight: 44 },
  secondaryLabel: { alignSelf: "stretch", textAlign: "center" },
});

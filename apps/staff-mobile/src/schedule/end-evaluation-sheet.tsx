import type { AdminEvaluationDto } from "@pilates/api-contracts";
import { ConfirmationSheet, SheetFact, spacing, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { FailureNotice } from "../administrator/review-pieces";
import { awaitsPayment, isPaid, sheetWhen } from "./admin-evaluations";

/**
 * E-H15a «¿Liberar este horario?» for a paid evaluation, E-H15c «¿Cancelar
 * esta evaluación?» for an included one or a transfer not approved yet (V07-09): the facts, «No se puede deshacer.»
 * and the one outlined Destructivo action. A refusal shows in red inside.
 */
export function EndEvaluationSheet({
  busy,
  evaluation,
  failed,
  onConfirm,
  onDismiss,
  visible,
}: {
  busy: boolean;
  evaluation: AdminEvaluationDto;
  failed: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
  visible: boolean;
}) {
  const paid = isPaid(evaluation);
  return (
    <ConfirmationSheet
      busy={busy}
      confirmLabel={paid ? "Sí, liberar horario" : "Sí, cancelar evaluación"}
      onConfirm={onConfirm}
      onDismiss={onDismiss}
      testID={paid ? "release-evaluation-sheet" : "cancel-evaluation-sheet"}
      title={paid ? "¿Liberar este horario?" : "¿Cancelar esta evaluación?"}
      tone="destructivo"
      visible={visible}
    >
      <View style={styles.facts}>
        <SheetFact icon="calendar" text={sheetWhen(evaluation)} />
        <SheetFact
          icon="bell"
          text={paid ? "Le avisamos y elige otro horario" : "Le avisamos y el horario queda libre"}
        />
        {paid ? null : (
          <SheetFact
            icon="receipt"
            text={
              awaitsPayment(evaluation)
                ? "Su pago aún no está aprobado: queda rechazado"
                : "Puede reservar otra dentro de las fechas de su plan"
            }
          />
        )}
      </View>
      <Text variant="cuerpo">No se puede deshacer.</Text>
      <FailureNotice
        message={
          failed
            ? paid
              ? "No pudimos liberar el horario."
              : "No pudimos cancelar la evaluación."
            : null
        }
      />
    </ConfirmationSheet>
  );
}

const styles = StyleSheet.create({
  facts: { gap: spacing.xs },
});

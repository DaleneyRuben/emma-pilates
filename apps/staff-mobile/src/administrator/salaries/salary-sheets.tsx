import {
  Calendar,
  colors,
  ConfirmationSheet,
  fieldTextProps,
  radii,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { parseCountedCentavos } from "../../cash-close/cash-close-format";
import { moneyWithCents, paidOnLabel } from "./salary-format";

const amountQuestion = "¿Cuánto le pagas?";

/** «450,00» for the field, from centavos. */
const typed = (centavos: number) => moneyWithCents(centavos).replace("Bs ", "").replace(/\./g, "");

/**
 * E-D32e/f: «Cambiar monto» opens «Monto», the amount actually paid in the
 * large amount field of Cerrar caja (S25), prefilled with what she is owed;
 * the question is the field's VoiceOver label only, as the board draws none.
 */
export function AmountSheet({
  centavos,
  onClose,
  onSave,
  visible,
}: {
  centavos: number;
  onClose: () => void;
  onSave: (centavos: number) => void;
  visible: boolean;
}) {
  const [text, setText] = useState(() => typed(centavos));
  const parsed = parseCountedCentavos(text);
  const valid = parsed !== null && parsed > 0;
  return (
    <ConfirmationSheet
      confirmDisabledReason={valid ? undefined : "Escribe un monto mayor a cero."}
      confirmLabel="Usar este monto"
      confirmTestID="salary-amount-confirm"
      onConfirm={() => {
        if (valid) onSave(parsed);
      }}
      onDismiss={onClose}
      title="Monto"
      tone="primary"
      visible={visible}
    >
      <View style={[styles.amount, !valid && styles.amountWrong]}>
        <Text variant="titulo-fila">Bs</Text>
        <TextInput
          {...fieldTextProps(text, "cifra-grande")}
          accessibilityLabel={amountQuestion}
          keyboardType="decimal-pad"
          onChangeText={setText}
          placeholder="0"
          returnKeyType="done"
          style={[fieldTextProps(text, "cifra-grande").style, styles.input]}
          testID="salary-amount-input"
          value={text}
        />
      </View>
    </ConfirmationSheet>
  );
}

const monthOf = (day: string) => day.slice(0, 7);

/**
 * E-D32g/h: «Fecha del pago · Cambiar» opens the day she paid, in the
 * current month up to today (`date_in_future`). The calendar opens on its
 * first month, so an earlier month would hide today.
 */
export function PaidOnSheet({
  day,
  onClose,
  onSave,
  today,
  visible,
}: {
  day: string;
  onClose: () => void;
  onSave: (day: string) => void;
  today: string;
  visible: boolean;
}) {
  const [picked, setPicked] = useState(day);
  const [future, setFuture] = useState(false);
  return (
    <ConfirmationSheet
      confirmLabel="Usar esta fecha"
      confirmTestID="salary-date-confirm"
      onConfirm={() => onSave(picked)}
      onDismiss={onClose}
      title="Fecha del pago"
      tone="primary"
      visible={visible}
    >
      <View style={styles.calendar} testID="salary-calendar">
        <Calendar
          firstMonth={monthOf(today)}
          isOff={(candidate) => candidate > today}
          lastMonth={monthOf(today)}
          onPressDay={(candidate) => {
            setFuture(candidate > today);
            if (candidate <= today) setPicked(candidate);
          }}
          rangeEnd={picked}
          rangeStart={picked}
          today={today}
        />
      </View>
      <Text tone={future ? "destructivo" : "ink"} variant="cuerpo">
        {future ? "El pago no puede tener una fecha futura." : paidOnLabel(picked, today)}
      </Text>
    </ConfirmationSheet>
  );
}

const styles = StyleSheet.create({
  amount: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.text,
    borderRadius: radii.button,
    borderWidth: 2,
    flexDirection: "row",
    gap: spacing.md,
    height: 88,
    paddingHorizontal: spacing.lgXl,
  },
  amountWrong: { borderColor: colors.destructivo },
  // E-D32g: the calendar is a closed card (344u).
  calendar: {
    ...surfaces.outlined,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.smLg,
    paddingTop: spacing.xs,
  },
  input: { flex: 1, padding: 0 },
});

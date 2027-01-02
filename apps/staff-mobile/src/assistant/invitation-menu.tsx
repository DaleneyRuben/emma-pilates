import {
  colors,
  FormSheet,
  Glyph,
  SheetHeading,
  spacing,
  Text,
  RowLines,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

type Option = {
  detail?: string;
  disabled?: boolean;
  label: string;
  onPress: () => void;
  tone?: "error";
};

// An option that is off fades in its place, in line with the one over it
// (STA-020), as a sheet's row that waits (follow-up 361); its detail line says why.
function MenuRow({ detail, disabled = false, label, onPress, tone }: Option) {
  const error = tone === "error";
  return (
    <Pressable
      accessibilityLabel={detail === undefined ? label : `${label}, ${detail}`}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, disabled && styles.off, pressed && styles.pressed]}
    >
      <View style={styles.disc}>
        <Glyph color={colors.text} name={error ? "cross" : "message"} size={20} strokeWidth={1.7} />
      </View>
      <View style={styles.body}>
        <Text variant="titulo-fila">{label}</Text>
        {detail === undefined ? null : <Text variant="secundario">{detail}</Text>}
      </View>
    </Pressable>
  );
}

/**
 * S06's «Más opciones de la invitación» sheet (E-C13): the core sheet with its
 * X, «Invitación de Valentina», and the two ways on split by hairlines. Their
 * detail lines show only when cancelling is blocked (E-C13a).
 */
export function InvitationMenu({
  cancellable,
  firstName,
  onCancel,
  onChangeEmail,
  onClose,
  visible,
}: {
  cancellable: boolean;
  firstName: string;
  onCancel: () => void;
  onChangeEmail: () => void;
  onClose: () => void;
  visible: boolean;
}) {
  return (
    <FormSheet onClose={onClose} testID="invitation-menu" visible={visible}>
      <SheetHeading>{`Invitación de ${firstName}`}</SheetHeading>
      <View>
        <RowLines testID="invitation-menu-hairline">
          <MenuRow
            detail={cancellable ? undefined : "Anula los enlaces al correo anterior"}
            label="Cambiar correo"
            onPress={onChangeEmail}
          />
          <MenuRow
            detail={cancellable ? undefined : "Ya tiene pagos o reservas"}
            disabled={!cancellable}
            label="Cancelar invitación"
            onPress={onCancel}
            tone="error"
          />
        </RowLines>
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xxs },
  // FIX-089: the icon stands alone, with no tinted disc behind it.
  disc: { alignItems: "center", justifyContent: "center", width: 24 },
  off: { opacity: 0.45 },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.mdLg,
    minHeight: 64,
    paddingVertical: spacing.mdLg,
  },
});

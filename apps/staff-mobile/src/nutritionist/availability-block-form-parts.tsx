import { formatListDate } from "@pilates/api-contracts";
import {
  agendaDayChipLabel,
  Chevron,
  chipStyles,
  colors,
  radii,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

/** Tester OBS4 (round 2 rule): a disabled «Guardar» names what is missing. */
export function missingChoice(choices: {
  branchId: string | null;
  endsAtLocal: string | null;
  startsAtLocal: string | null;
  weekday: number | null;
}): string | undefined {
  if (choices.weekday === null) return "Elige un día";
  if (choices.branchId === null) return "Elige la sucursal";
  if (choices.startsAtLocal === null) return "Elige la hora de inicio";
  if (choices.endsAtLocal === null) return "Elige la hora de fin";
  return undefined;
}

const blockProblems: Record<string, string> = {
  availability_block_overlap: "Se superpone con otro de tus horarios.",
  availability_block_invalid_range:
    "Revisa las horas: el horario debe durar al menos 45 minutos, en tramos de 15.",
  availability_block_effective_date_past: "Elige hoy o una fecha posterior.",
  availability_block_ended: "Este horario ya termina antes de esa fecha.",
  availability_block_not_found: "Este horario ya no existe.",
  branch_not_assigned: "Ya no tienes asignada esa sucursal.",
};

export const saveFailureMessage = "No pudimos guardar el horario. Inténtalo de nuevo.";

export const problemMessage = (body: unknown): string => {
  const code =
    typeof body === "object" && body !== null ? (body as { code?: unknown }).code : undefined;
  return (typeof code === "string" ? blockProblems[code] : undefined) ?? saveFailureMessage;
};

export const keptLine = (count: number): string =>
  count === 1
    ? "La evaluación ya reservada se mantiene."
    : `Las ${count} evaluaciones ya reservadas se mantienen.`;

export function Pill({
  label,
  onPress,
  selected,
  accessibilityLabel = label,
  fill = false,
}: {
  label: string;
  onPress: () => void;
  selected: boolean;
  accessibilityLabel?: string;
  /** S17's «Día» grid: the tiles share the row instead of wrapping. */
  fill?: boolean;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.pill, chipStyles.box, fill && styles.fill, selected && chipStyles.boxSelected]}
    >
      {/* The same `pastilla` chosen or not: only the ground and the tone change. */}
      <Text
        // Seven days in a narrow phone's row, as the day strip's (STA-044).
        maxFontSizeMultiplier={fill ? 1.1 : undefined}
        tone={selected ? "onDark" : "ink"}
        variant="pastilla"
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** S17's «A partir del» tile, thinly outlined on its closed card: the weekday (or «Hoy») over the `cifra` day number. */
export function DateTile({
  accessibilityLabel,
  date,
  onPress,
  selected,
  today,
}: {
  accessibilityLabel: string;
  date: string;
  onPress: () => void;
  selected: boolean;
  today: string;
}) {
  const { weekday, day } = agendaDayChipLabel(date);
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[chipStyles.box, styles.tile, selected && chipStyles.boxSelected]}
    >
      <Text tone={selected ? "onDark" : "ink"} variant="pastilla">
        {date === today ? "Hoy" : weekday.toLowerCase()}
      </Text>
      <Text tone={selected ? "onDark" : "ink"} variant="numero-dia">
        {day}
      </Text>
    </Pressable>
  );
}

/** E-N07, N08 (BG-6): «Hasta (opcional)» with «Sin fecha de fin» or the block's last day. */
export function LastDayField({ onPress, value }: { onPress: () => void; value: string | null }) {
  const shown = value === null ? "Sin fecha de fin" : formatListDate(value);
  return (
    <Pressable
      accessibilityLabel={`Hasta: ${shown}`}
      accessibilityRole="button"
      onPress={onPress}
      style={styles.lastDay}
    >
      <Text variant="secundario">Hasta (opcional)</Text>
      <View style={styles.lastDayValue}>
        <Text variant="titulo-fila">{shown}</Text>
        <Chevron size={16} tone="muted" />
      </View>
    </Pressable>
  );
}

export const pillRow = { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm } as const;

// Boards N07–N08: the day tiles are 44 tall with radius 12; the date tiles 48
// wide; both keep palette B's chosen and outlined looks.
const styles = StyleSheet.create({
  pill: {
    alignItems: "center",
    borderRadius: radii.pill,
    justifyContent: "center",
    minHeight: 44,
    minWidth: 48,
    paddingHorizontal: spacing.mdLg,
  },
  // Board N08: a 44 tall white row with the 1.5 pt 400 outline, the day and a chevron on its right.
  lastDay: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: radii.inset,
    borderWidth: 1.5,
    columnGap: spacing.smLg,
    flexDirection: "row",
    // STB-022: with large letters the day goes under its label.
    flexWrap: "wrap",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.sm,
  },
  lastDayValue: { alignItems: "center", flexDirection: "row", gap: 6 },
  fill: { borderRadius: 12, flex: 1, minHeight: 44, minWidth: 0, paddingHorizontal: 0 },
  tile: {
    alignItems: "center",
    borderColor: colors.borderStrong,
    borderRadius: 12,
    borderWidth: 1,
    gap: spacing.xxs,
    height: 60,
    justifyContent: "center",
    width: 48,
  },
});

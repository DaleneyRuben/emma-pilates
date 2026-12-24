import type { EquipmentDto } from "@pilates/api-contracts";
import {
  chipStyles,
  colors,
  radii,
  spacing,
  surfaces,
  SwitchTrack,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { CardLabel } from "../ui/card-pieces";

// S26's pieces (FIX-067, FIX-076): the labelled numbered tiles and the switch of a per-unit
// type, and the damage counter of a by-quantity type. The tiles are options, with no lines;
// the counter and the switch stand between lines (I10, I11, 344u).

/** «1 que se puede usar», «11 que se pueden usar». */
export const usableUnits = (count: number) =>
  count === 1 ? "1 que se puede usar" : `${count} que se pueden usar`;

/** «del Reformer 3», «de la Silla 1». */
export const ofUnit = (piece: EquipmentDto) =>
  `${/a$/i.test(piece.typeName.split(" ")[0] ?? "") ? "de la" : "del"} ${unitName(piece)}`;

export const unitName = (piece: EquipmentDto) => `${piece.typeName} ${piece.number}`;

export function UnitTiles({
  chosenId,
  label,
  onChoose,
  units,
}: {
  chosenId: string | null;
  label: string;
  onChoose: (piece: EquipmentDto) => void;
  units: EquipmentDto[];
}) {
  return (
    <View style={units.length === 1 ? styles.single : styles.options} testID="report-fault-units">
      <CardLabel>Número del equipo</CardLabel>
      <View accessibilityLabel={label} style={styles.tiles}>
        {units.map((piece) => {
          const selected = piece.id === chosenId;
          const out = piece.status === "out_of_service";
          return (
            <Pressable
              accessibilityLabel={out ? `${unitName(piece)}, fuera de servicio` : unitName(piece)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={piece.id}
              onPress={() => onChoose(piece)}
              style={[
                styles.tile,
                chipStyles.box,
                out && styles.tileWithNote,
                selected && chipStyles.boxSelected,
              ]}
            >
              <Text tone={selected ? "onDark" : "ink"} variant="titulo-fila">
                {`N.º ${piece.number}`}
              </Text>
              {out ? (
                <Text style={styles.tileOut} tone={selected ? "onDark" : "ink"} variant="pastilla">
                  fuera de servicio
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function StepButton({
  disabled,
  label,
  onPress,
  symbol,
}: {
  disabled: boolean;
  label: string;
  onPress: () => void;
  symbol: string;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={[styles.step, disabled && styles.stepDisabled]}
    >
      <Text variant="boton-contorno">{symbol}</Text>
    </Pressable>
  );
}

export function DamageCounter({
  count,
  onChange,
  titled,
  usable,
}: {
  count: number;
  onChange: (count: number) => void;
  /** E-I11b: left out while the red notice already says how many are usable. */
  titled: boolean;
  usable: number;
}) {
  // Redesign E-I11a: one short line once every one is reported.
  if (usable === 0)
    return (
      <View style={styles.card}>
        <Text variant="cuerpo">Todos ya están reportados.</Text>
      </View>
    );
  return (
    <View style={styles.card} testID="report-fault-counter">
      {titled ? <Text variant="titulo-fila">{`Hay ${usableUnits(usable)}`}</Text> : null}
      <Text variant="cuerpo">¿Cuántos se dañaron?</Text>
      <View style={styles.stepper}>
        <StepButton
          disabled={count <= 1}
          label="Uno menos"
          onPress={() => onChange(count - 1)}
          symbol="−"
        />
        <Text
          accessibilityLabel={`${count} dañados`}
          accessibilityLiveRegion="polite"
          style={styles.count}
          testID="report-fault-count"
          variant="cifra-grande"
        >
          {String(count)}
        </Text>
        <StepButton
          disabled={count >= usable}
          label="Uno más"
          onPress={() => onChange(count + 1)}
          symbol="+"
        />
      </View>
    </View>
  );
}

export function OutOfServiceSwitch({
  onChange,
  value,
}: {
  onChange: (value: boolean) => void;
  value: boolean;
}) {
  return (
    <Pressable
      accessibilityLabel="No se puede usar"
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={styles.switchRow}
    >
      <View style={styles.switchText}>
        <Text variant="titulo-fila">No se puede usar</Text>
      </View>
      <SwitchTrack on={value} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, gap: spacing.smLg, paddingVertical: spacing.lg },
  count: { minWidth: 40, textAlign: "center" },
  options: { ...surfaces.controls, gap: spacing.smLg },
  // E-I10c: one unit alone is a fact, between lines.
  single: { ...surfaces.card, gap: spacing.smLg, paddingVertical: spacing.md },
  // Board I11: the stepper's square buttons, white with an ink outline.
  step: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.text,
    borderWidth: 1.5,
    borderRadius: radii.button,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  // The system's disabled look (audit c3): the 50 ground and the 400 outline,
  // the symbol in full ink; never dimmed.
  stepDisabled: { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderStrong },
  stepper: { alignItems: "center", flexDirection: "row", gap: spacing.xlSm },
  switchRow: {
    ...surfaces.card,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.mdLg,
  },
  switchText: { flex: 1, gap: spacing.xxs },
  tile: {
    alignItems: "center",
    borderRadius: radii.inset,
    height: 44,
    justifyContent: "center",
    paddingHorizontal: spacing.smd,
    width: 72,
  },
  tileOut: { textAlign: "center" },
  tileWithNote: { height: 62 },
  tiles: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});

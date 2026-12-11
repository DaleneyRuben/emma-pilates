import type { ReferredClientDto } from "@pilates/api-contracts";
import { colors, SectionTitle, spacing, surfaces, Text } from "@pilates/mobile-core";
import { Fragment } from "react";
import { StyleSheet, View } from "react-native";

// BKM-014's invitation statuses. The API says the class was booked, not taken.
const invitationStatus = {
  registered: "Registrada",
  class_booked: "Clase reservada",
  bought: "Compró su plan",
} as const;

// Round 2 (C16s, 16Ts): only the class she earned the host gets a line;
// the status beside the name says the rest.
const earned = "Ganaste 1 clase";

// Testing session (#20 + #22): no Guest Pass was opened for her, because the
// code was not active or the month's friend was already invited; the line
// names neither. Older APIs leave `freeClass` out.
const noFreeClass = "No recibió la clase gratis.";

const steps = [
  "1. Compartes tu código.",
  "2. Tu amiga toma una clase gratis.",
  "3. Si compra su primer plan, tú ganas una clase.",
] as const;

/**
 * C16's «Cómo funciona» (Rosa Emma): three plain lines and the limits line in
 * one white card, no numbered discs.
 */
export function HowItWorks() {
  return (
    <View>
      <SectionTitle>Cómo funciona</SectionTitle>
      <View style={styles.card} testID="referral-how-it-works">
        <View style={styles.steps}>
          {steps.map((step) => (
            <Text key={step} variant="cuerpo">
              {step}
            </Text>
          ))}
        </View>
        <Text variant="secundario">Puedes invitar a una amiga por mes.</Text>
      </View>
    </View>
  );
}

function detailLine(entry: ReferredClientDto): string | null {
  if (entry.freeClass === false) return noFreeClass;
  return entry.invitationStatus === "bought" ? earned : null;
}

/**
 * C16s' «Tus invitadas»: initials, the name with the invitation's status on
 * its right, and a line under them only when there is one to add.
 */
export function ReferredList({ referred }: { referred: readonly ReferredClientDto[] }) {
  return (
    <View style={styles.group}>
      {referred.map((entry, index) => (
        <Fragment key={entry.referredClientId}>
          {index === 0 ? null : <View style={styles.hairline} />}
          <View style={styles.row}>
            {/* Redesign C16s (decision 2): her friend's initial on a 36 pt rosa profundo disc. */}
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={styles.initial}
              testID="referred-initial"
            >
              <Text tone="onDark" variant="compacto-600">
                {entry.referredName.trim().charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.label}>
              <View style={styles.nameLine}>
                <Text style={styles.label} variant="titulo-fila">
                  {entry.referredName}
                </Text>
                <Text variant="secundario">{invitationStatus[entry.invitationStatus]}</Text>
              </View>
              {detailLine(entry) === null ? null : (
                <Text variant="secundario">{detailLine(entry)}</Text>
              )}
            </View>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, gap: spacing.smLg, padding: spacing.lg },
  group: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.lg },
  initial: {
    alignItems: "center",
    backgroundColor: colors.text,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  label: { flex: 1, gap: 2 },
  nameLine: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  steps: { gap: spacing.sm },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.smLg,
  },
});

import type { ReferredClientDto } from "@pilates/api-contracts";
import { colors, spacing, surfaces, Text } from "@pilates/mobile-core";
import { Fragment } from "react";
import { StyleSheet, View } from "react-native";

import { wonAClass } from "./invite-copy";

// BKM-014's invitation statuses. The API says the class was booked, not taken.
const invitationStatus = {
  registered: "Registrada",
  class_booked: "Clase reservada",
  bought: "Compró su plan",
} as const;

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
            {/* Redesign C16s (decision 2): her friend's initial on a 36 pt #EFE1DD disc, in Plomo (344j). */}
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={styles.initial}
              testID="referred-initial"
            >
              <Text variant="boton-chico">{entry.referredName.trim().charAt(0).toUpperCase()}</Text>
            </View>
            <View style={styles.label}>
              <View style={styles.nameLine}>
                <Text style={styles.label} variant="titulo-seccion">
                  {entry.referredName}
                </Text>
                <Text variant="secundario">{invitationStatus[entry.invitationStatus]}</Text>
              </View>
              {wonAClass(entry) ? <Text variant="secundario">Ganaste 1 clase</Text> : null}
            </View>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  initial: {
    alignItems: "center",
    backgroundColor: colors.secondaryAccent,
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
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.smLg,
  },
});

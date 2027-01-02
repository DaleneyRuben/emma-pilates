import { useState } from "react";
import { Linking, Platform, Pressable, StyleSheet, View } from "react-native";

import { biometricCopy } from "../auth/biometric-copy";
import { useMobileIdentity } from "../auth/identity-provider";
import { reportRecoveredError } from "../monitoring/error-reporting";
import { AlertCard } from "../ui/alert-card";
import { Glyph } from "../ui/glyph";
import { SwitchTrack } from "../ui/switch-row";
import { Text } from "../ui/text";
import { colors, spacing } from "../ui/tokens";

type BiometricSwitchRowProps = {
  /**
   * «disc» draws the glyph on the 40 pt 100 disc of the Perfil rows (audit SE-02);
   * «plain» leaves it alone, as the Staff app's rows do (FIX-089).
   */
  appearance?: "disc" | "plain";
};

/**
 * «El interruptor de B»: Perfil's row that turns Face ID or the fingerprint
 * on for this phone. It draws nothing where the phone cannot use biometrics,
 * but a row card should leave it out too, so no hairline is drawn for it.
 */
export function BiometricSwitchRow({ appearance = "disc" }: BiometricSwitchRowProps) {
  const { biometrics } = useMobileIdentity();
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<"blocked" | "unavailable" | null>(null);

  if (!biometrics.available) return null;

  const copy = biometricCopy();
  const label = copy.switchLabel;
  // Only Settings gives the permission back: iOS never asks the app twice.
  const openSettings = () => {
    setAlert(null);
    void (
      Platform.OS === "ios"
        ? Linking.openSettings()
        : Linking.sendIntent("android.settings.SECURITY_SETTINGS")
    ).catch(reportRecoveredError);
  };
  const toggle = async (on: boolean) => {
    if (on && biometrics.blockedBySystem) {
      setAlert(
        copy.unavailable !== null && !biometrics.permissionRefused ? "unavailable" : "blocked",
      );
      return;
    }
    setBusy(true);
    try {
      if (on) await biometrics.enable();
      else await biometrics.disable();
    } catch (error) {
      // The switch keeps the state the identity still holds.
      reportRecoveredError(error);
    } finally {
      setBusy(false);
    }
  };
  const disc = appearance === "disc";

  return (
    <View style={[styles.row, !disc && styles.plainRow]} testID="biometric-switch-row">
      <View style={disc ? styles.disc : styles.plainIcon} testID="biometric-switch-disc">
        <Glyph color={colors.text} name={copy.glyph} size={disc ? 20 : 22} strokeWidth={1.6} />
      </View>
      {/* C18h1–h4 (owner Q3): the label alone; the note lives on the offer sheet. */}
      <Text style={styles.text} variant="titulo-fila">
        {label}
      </Text>
      {/* Audit CH-14 (C18h1): the board's own outlined switch, not the platform's. */}
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="switch"
        accessibilityState={{ checked: biometrics.enabled, disabled: busy }}
        disabled={busy}
        hitSlop={spacing.sm}
        onPress={() => void toggle(!biometrics.enabled)}
        testID="biometric-switch"
      >
        <SwitchTrack on={biometrics.enabled} />
      </Pressable>
      {/* E-F01i, C18h7: the brand's card, not the system's alert. */}
      <AlertCard
        actionLabel={copy.blocked.action}
        dismissLabel="Ahora no"
        message={copy.blocked.message}
        onAction={openSettings}
        onDismiss={() => setAlert(null)}
        title={copy.blocked.title}
        visible={alert === "blocked"}
      />
      {copy.unavailable === null ? null : (
        <AlertCard
          actionLabel="Entendido"
          message={copy.unavailable.message}
          onAction={() => setAlert(null)}
          onDismiss={() => setAlert(null)}
          title={copy.unavailable.title}
          visible={alert === "unavailable"}
        />
      )}
    </View>
  );
}

/** The line over it starts with its words, as over every row of Perfil. */
BiometricSwitchRow.rowLine = ({ appearance = "disc" }: BiometricSwitchRowProps) =>
  (appearance === "disc" ? 40 : 24) + spacing.smLg;

const styles = StyleSheet.create({
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  plainIcon: { alignItems: "center", justifyContent: "center", width: 24 },
  plainRow: { minHeight: 52, paddingVertical: spacing.smd },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    // As tall as the Perfil rows around it (C18h1).
    minHeight: 60,
    paddingVertical: spacing.sm,
  },
  text: { flex: 1 },
});

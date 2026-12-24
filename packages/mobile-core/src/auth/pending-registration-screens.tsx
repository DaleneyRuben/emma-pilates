import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "../ui/text";
import { FormField } from "../ui/form-field";
import { PrimaryButton } from "../ui/primary-button";
import { TextButton } from "../ui/text-button";
import { AuthenticationScreen, authStyles } from "./auth-layout";
import { FormAlert, WaitNotice } from "./auth-parts";
import { serverWaitSeconds, type AuthenticationApi } from "./authentication-api";
import { isEmailAddress } from "./email-address";
import { useCountdown } from "./countdown";
import { limitKeepsCurrentLink } from "./request-limit-copy";

// ADR-0029: the pending registration is removed after 7 days without a
// verification, correction, or resend; each correction or resend restarts it.
export const pendingRegistrationLifetimeMilliseconds = 7 * 24 * 60 * 60 * 1_000;

export type PendingRegistration = {
  email: string;
  /** When this device expects the pending registration to be removed. */
  pendingExpiresAt: number;
  registrationContinuation: string;
};

export function restartPendingWindow(
  pending: Omit<PendingRegistration, "pendingExpiresAt">,
): PendingRegistration {
  return {
    ...pending,
    pendingExpiresAt: Date.now() + pendingRegistrationLifetimeMilliseconds,
  };
}

export function RegistrationLapsed({
  onBack,
  onRegisterAgain,
}: {
  onBack: () => void;
  onRegisterAgain: () => void;
}) {
  return (
    <AuthenticationScreen
      actions={
        <>
          <PrimaryButton label="Registrarme de nuevo" onPress={onRegisterAgain} />
          <TextButton label="Ir a iniciar sesión" onPress={onBack} style={authStyles.link} />
        </>
      }
      badge={{ icon: "clock", tone: "primary" }}
      brand={false}
      title="El registro venció"
    >
      <Text variant="cuerpo">Pasaron 7 días sin verificar tu correo y borramos el registro.</Text>
    </AuthenticationScreen>
  );
}

export function CorrectEmailScreen({
  api,
  onBack,
  onCorrected,
  pending,
}: {
  api: AuthenticationApi;
  onBack: () => void;
  onCorrected: (pending: PendingRegistration) => void;
  pending: PendingRegistration;
}) {
  const [email, setEmail] = useState(pending.email);
  const [error, setError] = useState<string | undefined>(undefined);
  const [failure, setFailure] = useState<string | null>(null);
  const [waitSeconds, startWait] = useCountdown();
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setFailure(null);

    if (!isEmailAddress(email)) {
      setError("Escribe un correo electrónico válido.");
      return;
    }

    setError(undefined);
    setSubmitting(true);

    try {
      const result = await api.correctRegistrationEmail({
        email: email.trim(),
        registrationContinuation: pending.registrationContinuation,
      });
      onCorrected(restartPendingWindow({ ...pending, email: result.email }));
    } catch (failed) {
      const wait = serverWaitSeconds(failed);

      if (wait === null) {
        setFailure("No pudimos cambiar el correo. Inténtalo de nuevo.");
      } else {
        startWait(wait);
      }
      setSubmitting(false);
    }
  }

  return (
    <AuthenticationScreen
      brand={false}
      topBar={{ backLabel: "Revisa tu correo", onBack, title: "Cambiar correo" }}
    >
      <FormField
        autoCapitalize="none"
        error={error}
        keyboardType="email-address"
        label="Correo electrónico"
        onChangeText={setEmail}
        value={email}
      />
      {/* C01m3: between the field and «Enviar enlace», the danger aviso. */}
      {failure === null ? null : <FormAlert>{failure}</FormAlert>}
      {waitSeconds > 0 ? (
        <WaitNotice
          message={limitKeepsCurrentLink}
          remainingSeconds={waitSeconds}
          waitLabel="Podrás intentarlo en"
        />
      ) : null}
      <View style={styles.send}>
        <PrimaryButton
          busy={submitting}
          disabled={waitSeconds > 0}
          label="Enviar enlace"
          onPress={submit}
        />
      </View>
    </AuthenticationScreen>
  );
}

const styles = StyleSheet.create({
  // C01m: 26 over the button, 12 of them the column's gap.
  send: { marginTop: 14 },
});

import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { FormField } from "../ui/form-field";
import { PrimaryButton } from "../ui/primary-button";
import { AuthenticationScreen } from "./auth-layout";
import { FormAlert, WaitNotice } from "./auth-parts";
import { serverWaitSeconds, type AuthenticationApi } from "./authentication-api";
import { isEmailAddress } from "./email-address";
import type { EmailRequestLog } from "./email-request-log";
import { useCountdown } from "./countdown";
import { limitKeepsCurrentLink, ownWaitCopy } from "./request-limit-copy";
import { ResultScreen } from "./result-screen";
import { useEmailWait } from "./use-email-wait";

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
    <ResultScreen
      disc={{ icon: "clock", tone: "primary" }}
      note="Pasaron 7 días sin verificar tu correo y borramos el registro."
      primary={{ label: "Registrarme de nuevo", onPress: onRegisterAgain }}
      second={{ label: "Ir a iniciar sesión", onPress: onBack }}
      title="El registro venció"
    />
  );
}

export function CorrectEmailScreen({
  api,
  emailRequestLog,
  onBack,
  onCorrected,
  pending,
}: {
  api: AuthenticationApi;
  emailRequestLog: EmailRequestLog;
  onBack: () => void;
  onCorrected: (pending: PendingRegistration) => void;
  pending: PendingRegistration;
}) {
  const [email, setEmail] = useState(pending.email);
  const [error, setError] = useState<string | undefined>(undefined);
  const [failure, setFailure] = useState<string | null>(null);
  const [serverWait, startWait] = useCountdown();
  const { hold, wait: emailWait } = useEmailWait(emailRequestLog, email);
  const limited =
    serverWait > 0
      ? { message: limitKeepsCurrentLink, seconds: serverWait }
      : emailWait === null
        ? null
        : { message: ownWaitCopy(emailWait.limit), seconds: emailWait.seconds };
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setFailure(null);

    if (!isEmailAddress(email)) {
      setError("Escribe un correo electrónico válido.");
      return;
    }

    setError(undefined);
    // V03-24: the server would answer as if it had sent another one.
    if (hold()) return;
    setSubmitting(true);

    try {
      const result = await emailRequestLog.send(email, () =>
        api.correctRegistrationEmail({
          email: email.trim(),
          registrationContinuation: pending.registrationContinuation,
        }),
      );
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
      {limited === null ? null : (
        <WaitNotice
          message={limited.message}
          remainingSeconds={limited.seconds}
          waitLabel="Podrás intentarlo en"
        />
      )}
      <View style={styles.send}>
        <PrimaryButton
          busy={submitting}
          disabled={limited !== null}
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

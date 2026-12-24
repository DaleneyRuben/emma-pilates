import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "../ui/text";
import { FormField } from "../ui/form-field";
import { InlineError } from "../ui/inline-error";
import { PrimaryButton } from "../ui/primary-button";
import { isEmailAddress } from "./email-address";
import { AuthenticationScreen, authStyles } from "./auth-layout";
import { FormAlert, WaitNotice } from "./auth-parts";
import { serverWaitSeconds, type AuthenticationApi } from "./authentication-api";
import { useCountdown } from "./countdown";
import { limitKeepsAnyLink } from "./request-limit-copy";

/** 20 and S18: asks only for the link; the new password is set where it opens. */
export function RecoveryRequestScreen({
  api,
  onBack,
  teamAccess = false,
}: {
  api: AuthenticationApi;
  onBack: () => void;
  teamAccess?: boolean;
}) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const [failure, setFailure] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [waitSeconds, startWait] = useCountdown();
  const limited = waitSeconds > 0;

  async function submit() {
    setFailure(null);

    if (!isEmailAddress(email)) {
      setError("Escribe un correo electrónico válido.");
      return;
    }

    setError(undefined);
    setSubmitting(true);

    try {
      await api.requestPasswordRecovery(email.trim());
      setSentTo(email.trim());
    } catch (failed) {
      const wait = serverWaitSeconds(failed);

      if (wait === null) {
        setFailure("No pudimos enviar el enlace. Inténtalo de nuevo.");
      } else {
        startWait(wait);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const topBar = { backLabel: "Iniciar sesión", onBack, title: "Recuperar contraseña" };

  // C20b, E-A05: the header's «Iniciar sesión» is the only way back.
  if (sentTo !== null) {
    return (
      <AuthenticationScreen
        badge={{ icon: "check", tone: "success" }}
        brand={false}
        staff={teamAccess}
        title="Revisa tu correo"
        topBar={topBar}
      >
        <Text variant="cuerpo" style={teamAccess ? authStyles.centered : undefined}>
          {`Si hay una cuenta con ${sentTo}, te enviamos un enlace.`}
        </Text>
        <Text style={teamAccess ? authStyles.centered : undefined} variant="secundario">
          Vence en 30 minutos. Si no llega, revisa spam.
        </Text>
      </AuthenticationScreen>
    );
  }

  return (
    // FIX-090: the bar names the screen; no wordmark repeats a title under it.
    <AuthenticationScreen brand={false} teamAccess={teamAccess} topBar={topBar}>
      {limited ? (
        <WaitNotice
          message={limitKeepsAnyLink}
          remainingSeconds={waitSeconds}
          surface={teamAccess ? "ground" : "screen"}
          tone="ink"
          waitLabel="Podrás pedirlo en"
        />
      ) : null}
      <FormField
        autoCapitalize="none"
        autoComplete="email"
        error={error}
        keyboardType="email-address"
        label="Correo electrónico"
        onChangeText={setEmail}
        testID="recovery-email"
        value={email}
      />
      {/* C20c: the client's failure is the danger aviso; E-A04c (E31) keeps the
          staff's plain line with its alert icon. */}
      {failure === null ? null : teamAccess ? (
        <InlineError field>{failure}</InlineError>
      ) : (
        <FormAlert>{failure}</FormAlert>
      )}
      {teamAccess ? <View style={styles.beforeSubmit} /> : null}
      <PrimaryButton
        busy={submitting}
        disabled={limited}
        label="Enviar enlace"
        onPress={submit}
        testID="recovery-submit"
      />
    </AuthenticationScreen>
  );
}

// E-A04: 26 between the field and the button, the column's gap in it.
const styles = StyleSheet.create({ beforeSubmit: { height: 2 } });

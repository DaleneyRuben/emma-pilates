import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { FormField } from "../ui/form-field";
import { PrimaryButton } from "../ui/primary-button";
import { useIsTablet } from "../ui/tablet-layout";
import { isEmailAddress } from "./email-address";
import { AuthenticationScreen } from "./auth-layout";
import { FormAlert, WaitNotice } from "./auth-parts";
import { serverWaitSeconds, type AuthenticationApi } from "./authentication-api";
import { useCountdown } from "./countdown";
import { limitKeepsAnyLink } from "./request-limit-copy";
import { ResultScreen } from "./result-screen";

/** C20 and E-A04: asks only for the link; the new password is set where it opens. */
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
  const onSheet = useIsTablet();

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
      <ResultScreen
        disc={{ icon: "check", tone: "success" }}
        // STA-026: the address on a line of its own, never broken before «.com».
        note={`Si hay una cuenta con\n${sentTo},\nte enviamos un enlace.`}
        smallNote="Vence en 30 minutos. Si no llega, revisa spam."
        title="Revisa tu correo"
        topBar={topBar}
      />
    );
  }

  return (
    // FIX-090: the bar names the screen; no wordmark repeats a title under it.
    <AuthenticationScreen teamAccess={teamAccess} topBar={topBar}>
      {limited ? (
        <WaitNotice
          message={limitKeepsAnyLink}
          remainingSeconds={waitSeconds}
          surface={onSheet ? "sheet" : "screen"}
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
      {failure === null ? null : <FormAlert>{failure}</FormAlert>}
      <View style={styles.beforeSubmit} />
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

// C20, E-A04: 26 between the field and the button, the column's gap in it.
const styles = StyleSheet.create({ beforeSubmit: { height: 2 } });

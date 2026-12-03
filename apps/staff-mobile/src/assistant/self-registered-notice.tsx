import {
  colors,
  Glyph,
  InlineError,
  OutlinedButton,
  PrimaryButton,
  spacing,
  surfaces,
  Text,
  TextButton,
  useCountdown,
  WaitNotice,
} from "@pilates/mobile-core";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { AssistantApiError, createAssistantApi } from "./assistant-api";
import { accountEmailLimitCode, resendLimitNotice } from "./assistant-format";

const problemOf = (error: unknown) => (error instanceof AssistantApiError ? error : null);

/**
 * S05 «Verificación pendiente», also on S06: she registered herself, so only a
 * new verification link is offered, never an activation link.
 */
export function SelfRegisteredNotice({
  clientId,
  email,
  onOpen,
  surface = "screen",
}: {
  clientId: string;
  email: string;
  /** S05's «Ver clienta»; S06 already shows her. */
  onOpen?: () => void;
  /** «card» inside S06's pending card, «screen» on S05's form. */
  surface?: "card" | "screen";
}) {
  const fetcher = useStaffFetcher();
  const api = useMemo(() => createAssistantApi(fetcher), [fetcher]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [limited, setLimited] = useState(false);
  const [accountLimited, setAccountLimited] = useState(false);
  const [waitSeconds, startWait] = useCountdown();

  const send = async () => {
    setSending(true);
    setSent(false);
    setFailure(null);
    setLimited(false);
    setAccountLimited(false);
    try {
      await api.sendVerification(clientId);
      setSent(true);
    } catch (error) {
      const problem = problemOf(error);
      if (problem?.code === accountEmailLimitCode) {
        startWait(problem.retryAfterSeconds);
        setAccountLimited(true);
      } else if (problem?.code === "email_throttled") {
        startWait(problem.retryAfterSeconds);
        setLimited(true);
      } else {
        setFailure("No pudimos enviar el enlace. Inténtalo de nuevo.");
      }
    } finally {
      setSending(false);
    }
  };

  // E-C07: on S05 the notice is its own white card, an alert glyph on top.
  return (
    <View style={[styles.notice, surface === "screen" && styles.card]}>
      {surface === "screen" ? (
        <Glyph color={colors.text} name="alert" size={26} strokeWidth={1.6} />
      ) : null}
      <Text accessibilityRole="alert" variant="cuerpo">
        Este correo ya se registró desde la app y espera verificación. No cambiamos sus datos ni su
        contraseña.
      </Text>
      <Text variant="titulo-fila">{email}</Text>
      <Text variant="cuerpo">
        Puedes enviarle un enlace de verificación nuevo, válido por 24 horas. Los anteriores dejan
        de funcionar.
      </Text>
      {sent ? <Text variant="cuerpo">Enviamos un enlace de verificación nuevo.</Text> : null}
      {failure !== null ? <InlineError>{failure}</InlineError> : null}
      {(limited || accountLimited) && waitSeconds > 0 ? (
        <WaitNotice
          {...resendLimitNotice(accountLimited)}
          remainingSeconds={waitSeconds}
          // E-C07c: the aviso always sits inside a white card, S05's or S06's.
          surface="card"
        />
      ) : null}
      {/* E-C12a: inside the pending card the offer is a 44 pt outline, as
          «Registrar pago» below is the screen's solid action; S05 keeps it solid. */}
      {surface === "card" ? (
        <OutlinedButton
          busy={sending}
          disabled={waitSeconds > 0}
          label="Enviar enlace de verificación"
          onPress={() => void send()}
          size="compact"
        />
      ) : (
        <PrimaryButton
          busy={sending}
          disabled={waitSeconds > 0}
          label="Enviar enlace de verificación"
          onPress={() => void send()}
        />
      )}
      {onOpen ? <TextButton label="Ver clienta" onPress={onOpen} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, padding: spacing.xlSm },
  notice: { gap: spacing.md },
});

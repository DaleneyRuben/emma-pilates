import { useContext, useEffect, useEffectEvent, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { useMountedAt } from "../time/mounted-at";
import { PlacedHeader } from "../ui/drawn-top";
import { Glyph } from "../ui/glyph";
import { OutlinedButton } from "../ui/outlined-button";
import { PrimaryButton } from "../ui/primary-button";
import { BandScrollView, Screen } from "../ui/screen";
import { Text } from "../ui/text";
import { colors } from "../ui/tokens";
import { serverWaitSeconds, type AuthenticationApi } from "./authentication-api";
import { checkEmailLayout } from "./check-email-layout";
import { CheckEmailSheet, type CheckEmailSheetKind } from "./check-email-sheet";
import { useCountdown } from "./countdown";
import type { EmailRequestLog } from "./email-request-log";
import { type PendingRegistration, RegistrationLapsed } from "./pending-registration-screens";
import { limitKeepsSentLink, ownWaitCopy } from "./request-limit-copy";
import { SentEmail } from "./sent-email";
import { useRegistrationConfirmed } from "./use-registration-confirmed";

/**
 * «Revisa tu correo» (C01c; follow-up 361, 14B): what the email looks like and
 * where it went. Sending it again, correcting the address and cancelling live
 * behind «No me llegó». The screen reads the same whether or not the address
 * could register (ADR-0029), unless the email bounced (C01c3).
 */
export function CheckEmailScreen({
  api,
  emailRequestLog,
  onBack,
  onCancelled,
  onConfirmed,
  onCorrect,
  onRegisterAgain,
  onResent,
  pending,
  resendOnOpen = false,
}: {
  api: AuthenticationApi;
  emailRequestLog: EmailRequestLog;
  onBack: () => void;
  onCancelled: () => void;
  /** The email was confirmed elsewhere meanwhile (C01c2). */
  onConfirmed: () => void;
  onCorrect: () => void;
  onRegisterAgain: () => void;
  /** A resend restarts the 7-day window, whatever the neutral answer hides. */
  onResent: () => void;
  pending: PendingRegistration;
  /** Login's «Reenviar correo» (C01e2) opens this screen already sending. */
  resendOnOpen?: boolean;
}) {
  const [resent, setResent] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sheet, setSheet] = useState<CheckEmailSheetKind>(null);
  const [waitSeconds, startWait] = useCountdown();
  const [waitMessage, setWaitMessage] = useState(limitKeepsSentLink);
  const { height, width } = useWindowDimensions();
  const insetTop = useContext(SafeAreaInsetsContext)?.top ?? 0;
  const layout = checkEmailLayout({ height, insetTop, width });
  const shownAt = useMountedAt();
  const { bounced } = useRegistrationConfirmed(api, pending.registrationContinuation, onConfirmed);
  const resendNow = useEffectEvent(() => void resend());
  useEffect(() => {
    if (resendOnOpen) resendNow();
  }, [resendOnOpen]);

  if (shownAt >= pending.pendingExpiresAt) {
    return <RegistrationLapsed onBack={onBack} onRegisterAgain={onRegisterAgain} />;
  }

  /** V03-24: the address's own wait, unless the server gave a longer one. */
  function waits(): boolean {
    const own = emailRequestLog.wait(pending.email);
    if (own === null || own.seconds < waitSeconds) return waitSeconds > 0;
    startWait(own.seconds);
    setWaitMessage(ownWaitCopy(own.limit));
    return true;
  }

  function openOptions() {
    waits();
    setSheet("options");
  }

  async function resend() {
    if (waits()) {
      setSheet("options");
      return;
    }
    setSubmitting(true);
    setResent(false);
    setFailure(null);

    try {
      await emailRequestLog.send(pending.email, () =>
        api.resendRegistrationVerification(pending.registrationContinuation),
      );
      setSheet(null);
      setResent(true);
      onResent();
    } catch (error) {
      const wait = serverWaitSeconds(error);

      if (wait === null) {
        setSheet(null);
        setFailure("No pudimos reenviar el correo. Inténtalo de nuevo.");
      } else {
        // The countdown lives on the sheet's row (C01c5).
        startWait(wait);
        setWaitMessage(limitKeepsSentLink);
        setSheet("options");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function cancel() {
    setSubmitting(true);

    try {
      await api.cancelRegistration(pending.registrationContinuation);
      setSheet(null);
      onCancelled();
    } catch {
      setSheet(null);
      setResent(false);
      setFailure("No pudimos cancelar el registro. Inténtalo de nuevo.");
      setSubmitting(false);
    }
  }

  function correct() {
    setSheet(null);
    onCorrect();
  }

  const words = (
    <View style={[styles.words, !layout.tablet && styles.fill]}>
      <View
        accessibilityRole={bounced ? "alert" : undefined}
        testID={bounced ? "check-email-bounced" : "check-email-words"}
      >
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.15}
          style={[styles.centred, { marginTop: layout.titleTop }]}
          variant={layout.title}
        >
          {bounced ? "El correo no llegó" : "Revisa tu correo"}
        </Text>
        <Text style={[styles.centred, styles.line]} variant="cuerpo">
          {bounced ? "No pudimos entregar el correo a" : "Te enviamos este mensaje a"}
        </Text>
        <Text style={styles.centred} variant="valor">
          {pending.email}
        </Text>
      </View>
      <View style={layout.tablet ? styles.tabletSpace : styles.space} />
      <View style={{ paddingBottom: layout.footBottom }} testID="check-email-actions">
        {bounced ? (
          <PrimaryButton label="Cambiar correo" onPress={onCorrect} size="large" />
        ) : (
          <>
            {resent ? (
              <View accessibilityLiveRegion="polite" style={styles.notice} testID="resent-notice">
                <Glyph color={colors.text} name="check" size={18} strokeWidth={1.9} />
                <Text style={styles.noticeWords} variant="cuerpo">
                  Te enviamos otro correo. Usa el enlace más reciente.
                </Text>
              </View>
            ) : failure === null ? null : (
              <View style={styles.notice} testID="check-email-failure">
                <Glyph color={colors.destructivo} name="alert" size={18} strokeWidth={1.7} />
                <Text
                  accessibilityRole="alert"
                  style={styles.noticeWords}
                  tone="destructivo"
                  variant="cuerpo"
                >
                  {failure}
                </Text>
              </View>
            )}
            <OutlinedButton
              busy={submitting && sheet === null}
              label="No me llegó"
              onPress={openOptions}
              tone="rose"
            />
          </>
        )}
      </View>
    </View>
  );

  return (
    <Screen branch={layout.branch} decoration="rama" edges={[]} style={styles.screen}>
      <BandScrollView
        contentContainerStyle={[
          styles.page,
          { paddingHorizontal: layout.side, paddingTop: layout.contentTop },
          layout.lying && styles.beside,
        ]}
      >
        <View style={layout.lying ? styles.half : styles.drawing}>
          <SentEmail bounced={bounced} width={layout.drawing} />
        </View>
        {layout.lying ? <View style={styles.half}>{words}</View> : words}
        <PlacedHeader
          backLabel="Iniciar sesión"
          onBack={onBack}
          testID="check-email-header"
          top={layout.backTop}
        />
      </BandScrollView>
      <CheckEmailSheet
        kind={bounced ? null : sheet}
        onAskCancel={() => setSheet("cancel")}
        onCancel={cancel}
        onClose={() => setSheet(null)}
        onCorrect={correct}
        onResend={() => void resend()}
        submitting={submitting}
        waitMessage={waitMessage}
        waitSeconds={waitSeconds}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  beside: { alignItems: "center", flexDirection: "row", gap: 40 },
  centred: { textAlign: "center" },
  drawing: { alignItems: "center" },
  fill: { flexGrow: 1 },
  half: { alignItems: "center", flex: 1 },
  line: { marginTop: 10 },
  notice: { flexDirection: "row", gap: 8, justifyContent: "center", marginBottom: 16 },
  noticeWords: { flexShrink: 1 },
  page: { flexGrow: 1 },
  screen: { padding: 0 },
  space: { flexGrow: 1, minHeight: 22 },
  tabletSpace: { height: 44 },
  words: { alignSelf: "stretch" },
});

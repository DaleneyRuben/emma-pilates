import {
  acquisitionChannelRequired,
  type AcquisitionChannelChoice,
  formatCountdown,
  FormErrorSummary,
  FormField,
  bolivia,
  phoneProblem,
  storedPhone,
  type PhoneValue,
  NoticeRow,
  PhoneField,
  PrimaryButton,
  Screen,
  spacing,
  surfaces,
  Text,
  useCountdown,
  WaitNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { CardLabel } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { ClippedFormScrollView } from "../ui/foot-column";
import { CenteredCard } from "./assistant-layout";
import { AssistantApiError, createAssistantApi } from "./assistant-api";
import {
  accountEmailLimitCode,
  accountEmailLimitMessage,
  limitedEmailMessage,
} from "./assistant-format";
import { useAssistantWorkspace } from "./assistant-workspace";
import { ChannelGrid } from "./channel-grid";
import { SelfRegisteredNotice } from "./self-registered-notice";

type NewClientNavigation = {
  goBack: () => void;
  popToTop: () => void;
  navigate: (tab: "ClientsTab", params: { screen: "ClientSearch" }) => void;
  // The form is done once the account exists, so the overview replaces it.
  replace: (screen: "ClientOverview", params: { clientId: string; reopened?: boolean }) => void;
};

// The longest name and code an account takes (inviteClient).
const nameLength = 120;
const codeLength = 64;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Walkthrough 20: only a trainer or a friend hands over a code.
const referralLabels: Partial<Record<AcquisitionChannelChoice, string>> = {
  friend: "Código de la amiga (opcional)",
  trainer: "Código de la instructora (opcional)",
};

const problemOf = (error: unknown) => (error instanceof AssistantApiError ? error : null);

export function NewClientScreen() {
  const navigation = useNavigation<NewClientNavigation>();
  const fetcher = useStaffFetcher();
  const api = useMemo(() => createAssistantApi(fetcher), [fetcher]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState<PhoneValue>({ country: bolivia, digits: "" });
  const [channel, setChannel] = useState<AcquisitionChannelChoice | null>(null);
  const [referralCode, setReferralCode] = useState("");
  const [codeUnknown, setCodeUnknown] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  // Tester OBS7: each save with data missing scrolls up to the summary or first field.
  const [incompleteSaves, setIncompleteSaves] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [emailInUse, setEmailInUse] = useState(false);
  // An address the server refused: E-C06 says it as one badly written.
  const [emailRefused, setEmailRefused] = useState(false);
  const [accountLimited, setAccountLimited] = useState(false);
  const [waitSeconds, startWait] = useCountdown();
  const [selfRegistered, setSelfRegistered] = useState<{
    clientId: string;
    email: string;
  } | null>(null);

  const nameError = submitted && name.trim().length === 0 ? "Escribe el nombre." : undefined;
  const emailError = emailInUse
    ? "Este correo ya pertenece a otra cuenta."
    : emailRefused || (submitted && !emailPattern.test(email.trim()))
      ? "Escribe un correo válido."
      : undefined;

  // FIX-037: «Celular» is required, with its country (follow-up 236).
  const phoneMistake = phoneProblem(phone.country, phone.digits, "theirs");
  const phoneError = submitted && phoneMistake !== null ? phoneMistake : undefined;
  const channelError = submitted && channel === null ? acquisitionChannelRequired : undefined;

  // FormB (FIX-089): what a save is missing, named at the top of the form, only
  // when 3 or more fields are wrong (OQ-3 a); fewer, the red fields say it.
  const missing = [
    nameError === undefined ? null : "Nombre",
    // Audit E5 (E38): a correo already in use is said on its field, not missing.
    emailError === undefined || emailInUse ? null : "Correo electrónico",
    phoneError === undefined ? null : "Celular",
    channelError === undefined ? null : "¿Cómo nos conoció?",
  ].filter((label): label is string => label !== null);

  const workspace = useAssistantWorkspace();
  const openClient = (clientId: string, reopened = false) => {
    if (workspace.split) {
      // Tester 5b: the search beside her ficha no longer shows what found no one.
      workspace.resetSearch();
      workspace.show({ view: "overview", clientId, reopened });
      // Her file stands in Clientas, also when the form was opened from Hoy (audit 5-05).
      navigation.popToTop();
      navigation.navigate("ClientsTab", { screen: "ClientSearch" });
      return;
    }
    navigation.replace("ClientOverview", { clientId, reopened });
  };

  const create = async () => {
    setSubmitted(true);
    setFailure(null);
    setEmailInUse(false);
    setEmailRefused(false);
    setAccountLimited(false);
    setCodeUnknown(false);
    if (
      name.trim().length === 0 ||
      !emailPattern.test(email.trim()) ||
      phoneMistake !== null ||
      channel === null
    ) {
      setIncompleteSaves((count) => count + 1);
      return;
    }
    setSubmitting(true);
    const code = referralLabels[channel] === undefined ? "" : referralCode.trim();
    try {
      const result = await api.inviteClient({
        name: name.trim(),
        email: email.trim(),
        phone: storedPhone(phone.country, phone.digits),
        acquisitionChannel: channel,
        ...(code === "" ? {} : { referralCode: code }),
      });
      if (result.status === "verification_pending") {
        setSelfRegistered({ clientId: result.clientId, email: result.email });
        return;
      }
      openClient(result.clientId, result.status === "invitation_resent");
    } catch (error) {
      const problem = problemOf(error);
      if (problem?.code === "referral_code_invalid") {
        setCodeUnknown(true);
      } else if (problem?.code === "email_in_use") {
        setEmailInUse(true);
      } else if (
        problem?.code === "invalid_request" &&
        name.trim().length <= nameLength &&
        code.length <= codeLength
      ) {
        setEmailRefused(true);
        setIncompleteSaves((count) => count + 1);
      } else if (problem?.code === accountEmailLimitCode) {
        startWait(problem.retryAfterSeconds);
        setAccountLimited(true);
      } else if (problem?.code === "email_throttled") {
        startWait(problem.retryAfterSeconds);
        setFailure(limitedEmailMessage);
      } else {
        setFailure("No pudimos crear la cuenta. Inténtalo de nuevo.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const referralLabel = channel === null ? undefined : referralLabels[channel];
  // E-C05: the hint and «Crear cuenta» go together; walkthrough n.º 6 puts
  // them at the end of the form, scrolling with it, never pinned.
  const footer =
    selfRegistered !== null ? undefined : (
      <View style={styles.end} testID="new-client-end">
        {failure !== null ? (
          failure === limitedEmailMessage ? (
            <Text accessibilityRole="alert" style={styles.note} variant="secundario">
              {failure}
            </Text>
          ) : (
            <View accessibilityRole="alert">
              <NoticeRow bordered danger message={failure} />
            </View>
          )
        ) : null}
        {waitSeconds > 0 && !accountLimited ? (
          <Text
            style={styles.note}
            variant="secundario"
          >{`Podrás intentarlo en ${formatCountdown(waitSeconds)}.`}</Text>
        ) : (
          <Text style={styles.note} variant="secundario">
            Le enviaremos un enlace de activación al correo. Vence en 7 días.
          </Text>
        )}
        <PrimaryButton
          busy={submitting}
          disabled={waitSeconds > 0}
          label="Crear cuenta"
          onPress={() => void create()}
          testID="new-client-submit"
        />
      </View>
    );

  return (
    <Screen style={styles.screen}>
      {/* E-C05T: the header keeps the page margin; only the form is centred. */}
      <BackBar onBack={() => navigation.goBack()} title="Nueva clienta" />
      <CenteredCard maxWidth={560} style={styles.column}>
        <ClippedFormScrollView
          revealTopOn={incompleteSaves === 0 ? null : `incomplete-${incompleteSaves}`}
        >
          {selfRegistered !== null ? (
            <SelfRegisteredNotice
              clientId={selfRegistered.clientId}
              email={selfRegistered.email}
              onOpen={() => openClient(selfRegistered.clientId)}
            />
          ) : (
            <>
              {accountLimited && waitSeconds > 0 ? (
                <WaitNotice
                  message={accountEmailLimitMessage}
                  remainingSeconds={waitSeconds}
                  waitLabel="Podrás intentarlo en"
                />
              ) : null}
              {missing.length >= 3 ? <FormErrorSummary fields={missing} /> : null}
              <View style={styles.card}>
                <CardLabel>Datos</CardLabel>
                <FormField
                  autoCapitalize="words"
                  error={nameError}
                  label="Nombre"
                  onChangeText={setName}
                  testID="new-client-name"
                  value={name}
                />
                <FormField
                  autoCapitalize="none"
                  autoCorrect={false}
                  error={emailError}
                  keyboardType="email-address"
                  label="Correo electrónico"
                  onChangeText={(value) => {
                    setEmail(value);
                    setEmailInUse(false);
                    setEmailRefused(false);
                  }}
                  testID="new-client-email"
                  value={email}
                />
                <PhoneField
                  error={phoneError}
                  onChange={setPhone}
                  testID="new-client-phone"
                  value={phone}
                />
              </View>
              <View style={styles.card}>
                <CardLabel>¿Cómo nos conoció?</CardLabel>
                <ChannelGrid
                  error={channelError}
                  label="¿Cómo nos conoció?"
                  onChange={setChannel}
                  value={channel}
                />
                {referralLabel === undefined ? null : (
                  <FormField
                    autoCapitalize="characters"
                    autoCorrect={false}
                    error={codeUnknown ? "No encontramos ese código." : undefined}
                    label={referralLabel}
                    onChangeText={(value) => {
                      setReferralCode(value);
                      setCodeUnknown(false);
                    }}
                    testID="new-client-referral-code"
                    value={referralCode}
                  />
                )}
              </View>
              {footer}
            </>
          )}
        </ClippedFormScrollView>
      </CenteredCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // E-C05: each group of fields under its uppercase label, with no lines (344u).
  card: { ...surfaces.controls, gap: spacing.md },
  column: { gap: 0 },
  end: { ...surfaces.outlined, gap: spacing.sm, padding: spacing.lg },
  note: { textAlign: "center" },
  screen: { paddingHorizontal: spacing.lg },
});

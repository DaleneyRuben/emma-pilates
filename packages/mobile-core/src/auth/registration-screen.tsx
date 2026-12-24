import { useState } from "react";
import { emailAutofill, newPasswordAutofill } from "./autofill-fields";
import { Pressable, StyleSheet, View } from "react-native";

import {
  AcquisitionChannelField,
  type AcquisitionChannelChoice,
} from "../acquisition/acquisition-channel-field";
import { bolivia, phoneProblem, storedPhone } from "../account/phone-number";
import { Chevron } from "../ui/chevron";
import { FormErrorSummary } from "../ui/form-error-summary";
import { FormField } from "../ui/form-field";
import { Glyph } from "../ui/glyph";
import { PhoneField, type PhoneValue } from "../ui/phone-field";
import { PrimaryButton } from "../ui/primary-button";
import { Text } from "../ui/text";
import { colors, spacing } from "../ui/tokens";
import { isEmailAddress } from "./email-address";
import { AuthenticationScreen } from "./auth-layout";
import { FormAlert, WaitNotice } from "./auth-parts";
import { serverWaitSeconds, type AuthenticationApi } from "./authentication-api";
import { useCountdown } from "./countdown";
import { restartPendingWindow, type PendingRegistration } from "./pending-registration-screens";
import { limitKeepsAnyLink } from "./request-limit-copy";
import { useReferralCodeCheck } from "./use-referral-code-check";
import { ClipboardInviteSheet, useClipboardInvite } from "./clipboard-invite";

export const minimumPasswordLength = 8;

/** C6 B: the summary's line, «Revisa 2 datos antes de seguir». */
const reviewTitle = (count: number) =>
  count === 1 ? "Revisa 1 dato antes de seguir" : `Revisa ${count} datos antes de seguir`;

/** OQ-3 (a): the summary box shows from this many wrong fields (C01b2a vs C01b2d/e). */
const summaryFromFields = 3;

const referralProblems = new Set(["referral_code_invalid", "referral_self_reference"]);

function problemCode(error: unknown): string | null {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : null;
}

export function RegistrationScreen({
  api,
  initialReferralCode = null,
  onBack,
  onRegistered,
  readClipboardCode,
}: {
  api: AuthenticationApi;
  /** A friend's code it was given (invite link, install referrer, n.º 13). */
  initialReferralCode?: string | null;
  onBack: () => void;
  onRegistered: (registration: PendingRegistration) => void;
  /** iPhone only: the copied invite code, read once (n.º 13, C01b8). */
  readClipboardCode?: () => Promise<string | null>;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState<PhoneValue>({ country: bolivia, digits: "" });
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [channel, setChannel] = useState<AcquisitionChannelChoice | null>(null);
  const [referralOpen, setReferralOpen] = useState(initialReferralCode !== null);
  const [referralCode, setReferralCode] = useState(initialReferralCode ?? "");
  const [codeFocused, setCodeFocused] = useState(false);
  // A code that arrives while the form is open (the install referrer answers
  // late) fills an empty field.
  const [givenCode, setGivenCode] = useState(initialReferralCode);
  if (initialReferralCode !== givenCode) {
    setGivenCode(initialReferralCode);
    if (initialReferralCode !== null && referralCode.trim() === "") {
      setReferralOpen(true);
      setReferralCode(initialReferralCode);
    }
  }
  const [submitted, setSubmitted] = useState(false);
  const [referralError, setReferralError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [waitSeconds, startWait] = useCountdown();
  const clipboard = useClipboardInvite(
    api,
    initialReferralCode === null ? readClipboardCode : undefined,
  );
  // n.º 18: whose code it is, and the channel it marked by itself.
  const codeCheck = useReferralCodeCheck(api, referralOpen ? referralCode : "");
  const [markedBy, setMarkedBy] = useState<string | null>(null);
  // Adjusted while rendering when a new code is confirmed (React's pattern
  // for state that follows a value), so the chip is marked in the same frame.
  const [seenCheck, setSeenCheck] = useState(codeCheck);
  if (codeCheck !== seenCheck) {
    setSeenCheck(codeCheck);
    if (codeCheck.status === "valid") {
      setChannel(codeCheck.holderKind === "client" ? "friend" : "trainer");
      setMarkedBy(codeCheck.holderFirstName);
    }
  }
  const unknownCode =
    codeCheck.status === "unknown"
      ? `No encontramos el código ${codeCheck.code}. Revisa cómo lo escribiste.`
      : undefined;

  // C6 B: a short error under each marked field; the alert icon leads it (lote 2: no «!»).
  const nameError = submitted && name.trim() === "" ? "Escribe tu nombre" : undefined;
  const emailError = submitted && !isEmailAddress(email) ? "Escribe un correo válido" : undefined;
  const phoneMistake = phoneProblem(phone.country, phone.digits);
  const phoneError =
    !submitted || phoneMistake === null
      ? undefined
      : phone.digits.trim() === ""
        ? "Escribe tu número"
        : phoneMistake;
  const passwordError =
    submitted && password.length < minimumPasswordLength ? "Usa al menos 8 caracteres" : undefined;
  const confirmationEmpty = submitted && confirmation === "";
  const confirmationMismatch =
    submitted && !confirmationEmpty && passwordError === undefined && password !== confirmation;
  const channelError = submitted && channel === null ? "Elige una opción" : undefined;
  const missing = [
    [nameError, "Nombre"],
    [emailError, "Correo electrónico"],
    [phoneError, "Celular"],
    [passwordError, "Contraseña"],
    [confirmationEmpty || confirmationMismatch ? "wrong" : undefined, "Confirmar contraseña"],
    [channelError, "¿Cómo nos conociste?"],
  ]
    .filter(([problem]) => problem !== undefined)
    .map(([, label]) => label as string);
  const summaryShown = missing.length >= summaryFromFields;
  // C01b2a: under the summary an empty confirmation is marked by its red
  // border alone; without the summary it still says what to do.
  const confirmationError = confirmationMismatch
    ? "Las contraseñas no coinciden"
    : confirmationEmpty && !summaryShown
      ? "Repite la contraseña"
      : undefined;

  async function submit() {
    setSubmitted(true);
    setReferralError(false);
    setAttempts((count) => count + 1);
    setError(null);

    if (
      name.trim() === "" ||
      !isEmailAddress(email) ||
      phoneMistake !== null ||
      password.length < minimumPasswordLength ||
      password !== confirmation ||
      channel === null ||
      codeCheck.status === "unknown"
    ) {
      return;
    }

    setSubmitting(true);
    const code = referralCode.trim();

    try {
      const result = await api.register({
        acquisitionChannel: channel,
        email: email.trim(),
        name: name.trim(),
        password,
        phone: storedPhone(phone.country, phone.digits),
        ...(referralOpen && code !== "" ? { referralCode: code } : {}),
      });
      onRegistered(restartPendingWindow(result));
    } catch (failure) {
      const wait = serverWaitSeconds(failure);

      if (wait !== null) {
        startWait(wait);
      } else if (referralProblems.has(problemCode(failure) ?? "")) {
        setReferralError(true);
      } else {
        setError("No pudimos crear la cuenta. Inténtalo de nuevo.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthenticationScreen
      // n.º 6 (C01b3, C01b4): the button ends the form and scrolls with it.
      actions={
        <>
          <PrimaryButton
            busy={submitting}
            disabled={waitSeconds > 0}
            label="Crear cuenta"
            onPress={submit}
          />
          {/* C01b: the way back is the link alone, a plain 44 pt row. */}
          <View style={styles.loginLink} testID="registration-login-link">
            <Pressable
              accessibilityLabel="Inicia sesión"
              accessibilityRole="button"
              hitSlop={spacing.md}
              onPress={onBack}
            >
              <Text variant="enlace">Inicia sesión</Text>
            </Pressable>
          </View>
        </>
      }
      brand={false}
      // C01b3: the code field ends the form, so the form scrolls to its end.
      revealEndWithKeyboard={referralOpen && codeFocused}
      // E2: the server's error and the wait notice sit above the fields.
      // A repeated refusal scrolls up again: the key counts the attempts.
      revealTopOn={error !== null || waitSeconds > 0 ? String(attempts) : null}
      topBar={{ backLabel: "Iniciar sesión", onBack, title: "Crea tu cuenta" }}
    >
      {error === null ? null : <FormAlert>{error}</FormAlert>}
      {summaryShown ? <FormErrorSummary fields={missing} title={reviewTitle} /> : null}
      {waitSeconds > 0 ? (
        <WaitNotice
          message={limitKeepsAnyLink}
          remainingSeconds={waitSeconds}
          tone="ink"
          waitLabel="Podrás intentarlo en"
        />
      ) : null}
      <FormField
        autoCapitalize="words"
        error={nameError}
        label="Nombre"
        onChangeText={setName}
        value={name}
      />
      <FormField
        autoCapitalize="none"
        {...emailAutofill}
        error={emailError}
        keyboardType="email-address"
        label="Correo electrónico"
        onChangeText={setEmail}
        value={email}
      />
      <PhoneField error={phoneError} onChange={setPhone} value={phone} />
      <FormField
        {...newPasswordAutofill}
        error={passwordError}
        hint={passwordError === undefined ? "Mínimo 8 caracteres" : undefined}
        label="Contraseña"
        onChangeText={setPassword}
        secureTextEntry
        value={password}
      />
      <FormField
        {...newPasswordAutofill}
        error={confirmationError}
        label="Confirmar contraseña"
        onChangeText={setConfirmation}
        secureTextEntry
        style={confirmationEmpty && summaryShown ? styles.markedField : undefined}
        value={confirmation}
      />
      <AcquisitionChannelField
        error={channelError}
        locked={markedBy !== null && codeCheck.status === "valid"}
        onChange={setChannel}
        value={channel}
      />
      {/* C01b5/C01b6: the row stays above the open field, its chevron up. */}
      <Pressable
        accessibilityLabel="¿Tienes un código de referido?"
        accessibilityRole="button"
        accessibilityState={{ expanded: referralOpen }}
        onPress={() => setReferralOpen((open) => !open)}
        style={styles.referralToggle}
      >
        <Text style={styles.referralQuestion} variant="titulo-fila">
          ¿Tienes un código de referido?
        </Text>
        <Chevron
          direction={referralOpen ? "up" : "down"}
          size={18}
          strokeWidth={1.7}
          testID="referral-toggle-chevron"
        />
      </Pressable>
      {referralOpen ? (
        <View style={styles.referral}>
          <FormField
            autoCapitalize="characters"
            autoCorrect={false}
            error={unknownCode ?? (referralError ? "Revisa el código de referido" : undefined)}
            errorIcon={unknownCode === undefined ? undefined : "alert"}
            label="Código de referido"
            onBlur={() => setCodeFocused(false)}
            onChangeText={setReferralCode}
            onFocus={() => setCodeFocused(true)}
            value={referralCode}
          />
          {codeCheck.status === "valid" ? (
            <View style={styles.holder}>
              <Glyph color={colors.text} name="check" size={18} strokeWidth={1.7} />
              <Text variant="compacto-600">{`Código de ${codeCheck.holderFirstName}`}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      <ClipboardInviteSheet
        offer={clipboard.offer}
        onDismiss={clipboard.dismiss}
        onUse={(code) => {
          clipboard.dismiss();
          setReferralOpen(true);
          setReferralCode(code);
        }}
      />
    </AuthenticationScreen>
  );
}

const styles = StyleSheet.create({
  holder: { alignItems: "center", flexDirection: "row", gap: spacing.xs },
  loginLink: { alignItems: "center", justifyContent: "center", minHeight: 44 },
  // The field's 2 pt Destructivo error border, with no sentence under it.
  markedField: { borderColor: colors.destructivo, borderWidth: 2 },
  referral: { gap: spacing.xs },
  referralQuestion: { flex: 1 },
  referralToggle: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 44,
  },
});

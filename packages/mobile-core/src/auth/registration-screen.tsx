import { useRef, useState } from "react";
import { emailAutofill, newPasswordAutofill } from "./autofill-fields";
import type { View } from "react-native";

import { AcquisitionChannelField } from "../acquisition/acquisition-channel-field";
import { bolivia, phoneProblem, storedPhone } from "../account/phone-number";
import { FormField } from "../ui/form-field";
import { PhoneField, type PhoneValue } from "../ui/phone-field";
import { PrimaryButton } from "../ui/primary-button";
import { isEmailAddress } from "./email-address";
import { AuthenticationScreen } from "./auth-layout";
import { FormAlert, WaitNotice } from "./auth-parts";
import {
  isPasswordChecksBusy,
  serverWaitSeconds,
  type AuthenticationApi,
} from "./authentication-api";
import { useCountdown } from "./countdown";
import type { EmailRequestLog } from "./email-request-log";
import { restartPendingWindow, type PendingRegistration } from "./pending-registration-screens";
import { limitKeepsAnyLink, ownWaitCopy, passwordLineFull } from "./request-limit-copy";
import { ReferralCodeBlock } from "./referral-code-block";
import { useEmailWait } from "./use-email-wait";
import { useReferralCode } from "./use-referral-code";
import { ClipboardInviteSheet, useClipboardInvite } from "./clipboard-invite";

export const minimumPasswordLength = 8;

const referralProblems = new Set(["referral_code_invalid", "referral_self_reference"]);

function problemCode(error: unknown): string | null {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : null;
}

export function RegistrationScreen({
  api,
  emailRequestLog,
  initialReferralCode = null,
  onBack,
  onRegistered,
  readClipboardCode,
}: {
  api: AuthenticationApi;
  emailRequestLog: EmailRequestLog;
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
  const code = useReferralCode(api, initialReferralCode);
  const codeBlock = useRef<View>(null);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [waitSeconds, startWait] = useCountdown();
  const [waitMessage, setWaitMessage] = useState(limitKeepsAnyLink);
  const { hold, wait: emailWait } = useEmailWait(emailRequestLog, email);
  const waiting = waitSeconds > 0 || emailWait !== null;
  const clipboard = useClipboardInvite(
    api,
    initialReferralCode === null ? readClipboardCode : undefined,
  );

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
  const channelError = submitted && code.channel === null ? "Elige una opción" : undefined;
  const confirmationError = confirmationMismatch
    ? "Las contraseñas no coinciden"
    : confirmationEmpty
      ? "Repite la contraseña"
      : undefined;

  async function submit() {
    setSubmitted(true);
    code.setRefused(false);
    setAttempts((count) => count + 1);
    setError(null);

    if (
      name.trim() === "" ||
      !isEmailAddress(email) ||
      phoneMistake !== null ||
      password.length < minimumPasswordLength ||
      password !== confirmation ||
      code.channel === null ||
      code.check.status === "unknown"
    ) {
      return;
    }

    // V03-24: the server would answer «Revisa tu correo» and send nothing.
    if (hold()) return;

    setSubmitting(true);

    const registration = {
      acquisitionChannel: code.channel,
      email: email.trim(),
      name: name.trim(),
      password,
      phone: storedPhone(phone.country, phone.digits),
      ...(code.sent === "" ? {} : { referralCode: code.sent }),
    };
    try {
      const result = await emailRequestLog.send(email, () => api.register(registration));
      onRegistered(restartPendingWindow(result));
    } catch (failure) {
      const wait = serverWaitSeconds(failure);

      if (wait !== null) {
        setWaitMessage(isPasswordChecksBusy(failure) ? passwordLineFull : limitKeepsAnyLink);
        startWait(wait);
      } else if (referralProblems.has(problemCode(failure) ?? "")) {
        code.setRefused(true);
        setAttempts((count) => count + 1);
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
        <PrimaryButton busy={submitting} disabled={waiting} label="Crear cuenta" onPress={submit} />
      }
      // C01b3: the code field ends the form, so the form scrolls to its end.
      revealEndWithKeyboard={code.open && code.focused}
      // Each send takes her to the first field in red, also one the server refused.
      revealErrorOn={attempts}
      revealOpened={code.openedByAnswer ? codeBlock : undefined}
      // E2: the server's error and the wait notice sit above the fields.
      // A repeated refusal scrolls up again: the key counts the attempts.
      revealTopOn={error !== null || waiting ? String(attempts) : null}
      topBar={{ backLabel: "Iniciar sesión", onBack, title: "Crea tu cuenta" }}
    >
      {error === null ? null : <FormAlert>{error}</FormAlert>}
      {waitSeconds > 0 ? (
        <WaitNotice
          message={waitMessage}
          remainingSeconds={waitSeconds}
          waitLabel="Podrás intentarlo en"
        />
      ) : emailWait !== null ? (
        <WaitNotice
          message={ownWaitCopy(emailWait.limit)}
          remainingSeconds={emailWait.seconds}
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
        value={confirmation}
      />
      <AcquisitionChannelField error={channelError} onChange={code.choose} value={code.channel} />
      {code.open ? <ReferralCodeBlock code={code} ref={codeBlock} /> : null}
      <ClipboardInviteSheet
        offer={clipboard.offer}
        onDismiss={clipboard.dismiss}
        onUse={(copied) => {
          clipboard.dismiss();
          code.use(copied, clipboard.offer?.trainer === true ? "trainer" : "friend");
        }}
      />
    </AuthenticationScreen>
  );
}

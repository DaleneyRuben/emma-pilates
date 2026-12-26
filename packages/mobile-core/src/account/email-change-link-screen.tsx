import { useEffect, useState } from "react";

import type { EmailChangeCompletionResultDto } from "@pilates/api-contracts";

import type { AppRole } from "../auth/session-manager";

import { AuthenticationScreen, authStyles } from "../auth/auth-layout";
import { linkRefused } from "../auth/authentication-api";
import { useHoldBiometricsEnabledToast } from "../auth/biometrics-enabled-toast";
import { Text } from "../ui/text";
import type { OutcomeBadgeProps } from "../ui/outcome-badge";
import { PrimaryButton } from "../ui/primary-button";
import { TextButton } from "../ui/text-button";

type Answer = EmailChangeCompletionResultDto["status"];
/** `unanswered`: no answer came, so the change may be done or not. */
type Outcome = Answer | "unanswered";

type Shown = { badge?: OutcomeBadgeProps; title: string; body?: string };

/**
 * OQ-9 (a): the button names the person's own home (E-A10 «Ir a mi agenda»);
 * signed out it only goes on to Login.
 */
export function homeButtonLabel(role: AppRole | undefined): string {
  switch (role) {
    case "trainer":
    case "nutritionist":
      return "Ir a mi agenda";
    case "assistant":
      return "Ir a Hoy";
    case "administrator":
    case "coordinator":
      return "Ir a Inicio";
    case "client":
      return "Ir al inicio";
    default:
      return "Continuar";
  }
}

// 1-57: C01k2's words, as when the registration link gets no answer.
const unanswered: Shown = {
  badge: { icon: "mail", tone: "primary" },
  title: "No pudimos verificar tu enlace",
  body: "Revisa tu conexión.",
};
const copy: Record<Outcome, Shown> = {
  unanswered,
  changed: {
    badge: { icon: "check", tone: "success" },
    title: "Tu correo cambió",
    body: "Desde ahora inicia sesión con tu correo nuevo.",
  },
  expired: {
    badge: { icon: "clock", tone: "primary" },
    title: "Enlace vencido",
    body: "Pide el cambio de nuevo desde Editar perfil.",
  },
  // C26d: the title says it all.
  invalid: {
    title: "Enlace no válido",
  },
  email_unavailable: {
    badge: { icon: "mail", tone: "destructivo" },
    title: "Correo no disponible",
    body: "Ya está en uso. Usa otro desde Editar perfil.",
  },
};

// FIX-039 (DES-012): a Staff Member's change was asked by the studio.
const staffCopy: Record<Outcome, Shown> = {
  unanswered,
  changed: {
    badge: { icon: "check", tone: "success" },
    title: "Correo confirmado",
    body: "Desde ahora entras con tu correo nuevo.",
  },
  expired: {
    badge: { icon: "clock", tone: "primary" },
    title: "El enlace ya no sirve",
    body: "Pide otro en el estudio. Sigues entrando con tu correo anterior.",
  },
  // E-A10c keeps the slashed circle.
  invalid: { ...copy.invalid, badge: { icon: "blocked", tone: "primary" } },
  email_unavailable: {
    badge: { icon: "at", tone: "primary" },
    title: "No pudimos cambiar el correo",
    body: "Ese correo ya lo usa otra cuenta. Habla con el estudio.",
  },
};

const confirming = {
  badge: { icon: "mail", tone: "primary" },
  title: "Confirmando tu correo",
  body: "Estamos confirmando tu enlace.",
} as const;

// Opened from the link sent to the new address (IDN-008), signed in or not:
// completing it needs no session and starts none.
export function EmailChangeLinkScreen({
  api,
  audience = "client",
  doneLabel = "Continuar",
  onDone,
  opened,
  token,
}: {
  api: { completeEmailChange: (token: string) => Promise<{ status: Answer }> };
  /** «staff» when the studio asked for the change (FIX-039). */
  audience?: "client" | "staff";
  /** The button's words: {@link homeButtonLabel} of whoever is signed in. */
  doneLabel?: string;
  /** `changed` is true too when a try got no answer: the change may be done. */
  onDone: (changed: boolean) => void;
  /** The tapped link: a new object each time it is opened, with the same token. */
  opened?: object;
  token: string;
}) {
  // It has no tab bar: the toast waits for the home, as over the welcome.
  useHoldBiometricsEnabledToast(true);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [lastOpened, setLastOpened] = useState(opened);
  const retry = () => {
    setOutcome(null);
    setAttempt((current) => current + 1);
  };

  // Opened again: ask again only when the last try got no answer.
  if (opened !== lastOpened) {
    setLastOpened(opened);
    if (outcome === "unanswered") retry();
  }

  useEffect(() => {
    let active = true;
    api
      .completeEmailChange(token)
      .then((result) => {
        // A link whose answer was lost is answered «changed» again (1-57).
        if (active) setOutcome(result.status);
      })
      .catch((error: unknown) => {
        if (linkRefused(error)) {
          if (active) setOutcome("invalid");
          return;
        }
        if (active) setOutcome("unanswered");
      });
    return () => {
      active = false;
    };
  }, [api, attempt, token]);

  const shown: Shown =
    outcome === null ? confirming : (audience === "staff" ? staffCopy : copy)[outcome];

  const staff = audience === "staff";
  // C26 and E-A10: the outcome on the band (client) or in the card (staff).
  return (
    <AuthenticationScreen
      actions={
        outcome === null ? undefined : outcome === "unanswered" ? (
          <>
            <PrimaryButton label="Reintentar" onPress={retry} />
            <TextButton
              label={doneLabel}
              onPress={() => onDone(true)}
              style={staff ? undefined : authStyles.link}
            />
          </>
        ) : (
          <PrimaryButton label={doneLabel} onPress={() => onDone(outcome === "changed")} />
        )
      }
      badge={shown.badge}
      // C26b–e draw no brand; only C26's change shows the logo. Every state
      // draws the branch (rule A, follow-up 318).
      brand={staff || outcome === "changed"}
      staff={staff}
      title={shown.title}
    >
      {shown.body === undefined ? null : (
        <Text variant="cuerpo" style={staff ? authStyles.centered : undefined}>
          {shown.body}
        </Text>
      )}
    </AuthenticationScreen>
  );
}

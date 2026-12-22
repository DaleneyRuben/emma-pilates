import {
  completeEmailChange,
  type EmailChangeCompletionResultDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Check,
  CircleAlert,
  Clock,
  Mail,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import { adminFetch } from "../api/fetcher";
import { useDocumentTitle } from "../app/use-document-title";
import { buttonVariants } from "../components/ui/button";
import { TextLink } from "../components/ui/text-link";
import { AuthLayout, AuthMessage, AuthWaiting } from "./auth-layout";
import { authTextLinkClass } from "./back-to-login-link";

type Outcome = EmailChangeCompletionResultDto["status"];

// FIX-039 (DES-012): a Staff Member's change was asked by the studio, so each
// outcome sends her back to the studio. Completing needs no session.
const copy: Record<Outcome, { icon: LucideIcon; title: string; line: string }> =
  {
    changed: {
      icon: Check,
      title: "Correo confirmado",
      line: "Desde ahora entras con tu correo nuevo. Tu contraseña no cambió.",
    },
    expired: {
      icon: Clock,
      title: "El enlace ya no sirve",
      line: "Este enlace venció o ya no sirve. Pide en el estudio que te envíen otro; mientras tanto sigues entrando con tu correo anterior.",
    },
    email_unavailable: {
      icon: Mail,
      title: "No pudimos cambiar el correo",
      line: "Ese correo ya lo usa otra cuenta, así que no lo cambiamos. Habla con el estudio.",
    },
    invalid: {
      icon: CircleAlert,
      title: "Enlace no válido",
      line: "Este enlace no es válido.",
    },
  };

/**
 * The page the email-change link opens on a computer (the Staff app opens
 * it on a phone; the link page offers both, ADR-0095).
 */
export function ConfirmEmailPage({ token }: { token: string | undefined }) {
  useDocumentTitle("Confirmar correo");
  const completion = useQuery({
    queryKey: ["email-change-completion", token],
    queryFn: async () =>
      (
        (
          await completeEmailChange(
            { token: token ?? "" },
            undefined,
            adminFetch,
          )
        ).data as EmailChangeCompletionResultDto
      ).status,
    enabled: token !== undefined,
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });
  const outcome: Outcome | "loading" | "unavailable" =
    token === undefined
      ? "invalid"
      : completion.isPending
        ? "loading"
        : completion.isError
          ? "unavailable"
          : completion.data;

  return (
    <AuthLayout>
      {outcome === "loading" ? (
        <AuthWaiting>Confirmando tu correo…</AuthWaiting>
      ) : outcome === "unavailable" ? (
        <>
          <AuthMessage icon={Wifi} role="alert">
            No pudimos confirmar el correo. Inténtalo de nuevo en unos minutos.
          </AuthMessage>
          <TextLink asChild className={authTextLinkClass}>
            <Link to="/iniciar-sesion">Ir a iniciar sesión</Link>
          </TextLink>
        </>
      ) : (
        <>
          <AuthMessage icon={copy[outcome].icon} title={copy[outcome].title}>
            {copy[outcome].line}
          </AuthMessage>
          <Link to="/iniciar-sesion" className={buttonVariants({ size: "lg" })}>
            Ir a iniciar sesión
          </Link>
        </>
      )}
    </AuthLayout>
  );
}

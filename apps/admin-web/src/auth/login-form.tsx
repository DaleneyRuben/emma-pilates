import { zodResolver } from "@hookform/resolvers/zod";
import {
  createAdminWebAuthenticationSession,
  type CurrentAuthenticationPrincipalDto,
} from "@pilates/api-contracts";
import { Link } from "@tanstack/react-router";
import { Lock, Mail } from "../components/ui/icons";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { adminFetch } from "../api/fetcher";
import { isApiError } from "../api/problem";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../components/form/form";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { PasswordInput } from "../components/ui/password-input";
import { useStartSession } from "../session/use-start-session";
import { emailField } from "./auth-fields";
import { WarningRow } from "./auth-notices";
import { TextLink } from "../components/ui/text-link";
import { authTextLinkClass } from "./back-to-login-link";
import { WaitNotice } from "./request-limit-notice";
import { useCountdown } from "./use-countdown";

const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Escribe tu contraseña."),
});

type LoginValues = z.infer<typeof loginSchema>;

// The first is for this person's or network's own failed attempts; the second
// for a server with too many passwords to check at once (ADR-0120).
const waitMessages: Partial<Record<string, string>> = {
  login_throttled: "Demasiados intentos. Intenta de nuevo en un momento.",
  password_checks_busy: "Danos unos segundos.",
};

type Failure = "rejected" | "untrusted" | "unavailable" | null;

// ADR-0029: one neutral message for every rejected Login; the throttled
// state only follows the server's Retry-After (follow-up 37).
export function LoginForm({ redirect }: { redirect: string | undefined }) {
  const startSession = useStartSession();
  const [failure, setFailure] = useState<Failure>(null);
  const [waitSeconds, startWait] = useCountdown();
  const [waitMessage, setWaitMessage] = useState("");
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    try {
      const response = await createAdminWebAuthenticationSession(
        values,
        undefined,
        adminFetch,
      );
      await startSession(
        response.data as CurrentAuthenticationPrincipalDto,
        redirect,
      );
    } catch (error) {
      const wait = isApiError(error) ? waitMessages[error.code] : undefined;
      if (isApiError(error) && wait !== undefined) {
        setWaitMessage(wait);
        startWait(error.problem.retryAfterSeconds ?? 30);
      } else if (isApiError(error) && error.code === "authentication_failed") {
        setFailure("rejected");
      } else if (isApiError(error) && error.code === "untrusted_origin") {
        setFailure("untrusted");
      } else {
        setFailure("unavailable");
      }
    }
  });

  const throttled = waitSeconds > 0;

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3.5">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Correo electrónico</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  icon={Mail}
                  autoComplete="username"
                  placeholder="Ej.: tu@correo.com"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contraseña</FormLabel>
              <FormControl>
                <PasswordInput
                  icon={Lock}
                  autoComplete="current-password"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {throttled ? (
          <WaitNotice
            message={waitMessage}
            seconds={waitSeconds}
            waitLabel="Podrás intentarlo en"
          />
        ) : null}
        {!throttled && failure === "rejected" ? (
          <WarningRow>El correo o la contraseña no son correctos.</WarningRow>
        ) : null}
        {!throttled && failure === "untrusted" ? (
          <WarningRow>
            No podemos iniciar sesión desde esta dirección. Abre el panel desde
            su enlace habitual.
          </WarningRow>
        ) : null}
        {!throttled && failure === "unavailable" ? (
          <WarningRow>
            No pudimos iniciar sesión. Inténtalo de nuevo en unos minutos.
          </WarningRow>
        ) : null}
        <Button
          type="submit"
          size="lg"
          disabled={throttled}
          busy={form.formState.isSubmitting}
        >
          Iniciar sesión
        </Button>
        <TextLink asChild className={authTextLinkClass}>
          <Link to="/recuperar-contrasena">¿Olvidaste tu contraseña?</Link>
        </TextLink>
      </form>
    </Form>
  );
}

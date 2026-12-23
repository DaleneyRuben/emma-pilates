import { useDocumentTitle } from "../app/use-document-title";
import type { LoginNotice, LoginSearch } from "./auth-search";
import { AuthHeading, AuthLayout } from "./auth-layout";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { LoginForm } from "./login-form";

const notices: Record<LoginNotice, { icon: "check" | "info"; text: string }> = {
  "session-ended": {
    icon: "info",
    text: "Tu sesión terminó. Vuelve a iniciar sesión.",
  },
  activated: {
    icon: "check",
    text: "Tu cuenta está activa. Inicia sesión con tu nueva contraseña.",
  },
  "password-updated": {
    icon: "check",
    text: "Tu contraseña se actualizó. Inicia sesión con la nueva contraseña.",
  },
};

export function LoginPage({ search }: { search: LoginSearch }) {
  useDocumentTitle("Iniciar sesión");
  return (
    <AuthLayout>
      <AuthHeading
        title="Inicia sesión"
        line="Para Administración y Coordinación."
      />
      {search.notice === undefined ? null : (
        <NeutralNotice icon={notices[search.notice].icon}>
          {notices[search.notice].text}
        </NeutralNotice>
      )}
      <LoginForm redirect={search.redirect} />
    </AuthLayout>
  );
}

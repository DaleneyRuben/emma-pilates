import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AuthHeading, AuthLayout } from "../auth/auth-layout";
import { EmptyState } from "../components/ui/empty-state";
import { buttonVariants } from "../components/ui/button";
import { LoadingArea } from "../components/page/loading-area";
import { currentSessionQueryOptions } from "../session/session-queries";
import { AdminShell } from "../shell/admin-shell";

const title = "Página no encontrada";
const line = "La dirección que abriste no existe o cambió.";

const homeLink = (
  <Link to="/" className={buttonVariants({ size: "lg" })}>
    Volver al inicio
  </Link>
);

// FIX-090, 345 (RW-marco-404): an unknown address is answered inside the
// shell for whoever is signed in, and in the sign-in layout for a visitor.
export function NotFoundPage() {
  const session = useQuery(currentSessionQueryOptions());
  if (session.isPending) {
    return (
      <AuthLayout>
        <LoadingArea label="Cargando la página" delayed rows={3} />
      </AuthLayout>
    );
  }
  if (session.isError) {
    return (
      <AuthLayout>
        <AuthHeading title={title} line={line} />
        {homeLink}
      </AuthLayout>
    );
  }
  return (
    <AdminShell>
      <h1 className="tipo-titulo-pagina">{title}</h1>
      <EmptyState title={title} action={homeLink}>
        {line}
      </EmptyState>
    </AdminShell>
  );
}

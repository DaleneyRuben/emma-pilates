import { useRouter } from "@tanstack/react-router";
import { RotateCw } from "lucide-react";
import { Wifi } from "../components/ui/icons";
import { AuthLayout, AuthMessage } from "../auth/auth-layout";
import { Button } from "../components/ui/button";

// The session probe could not reach the backend: neither signed in nor
// signed out is known yet, so offer a retry rather than Login.
export function StartupErrorPage() {
  const router = useRouter();

  return (
    <AuthLayout>
      <h1 className="sr-only">Sin conexión</h1>
      <AuthMessage icon={Wifi} role="alert">
        No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de
        nuevo.
      </AuthMessage>
      <Button variant="outline" onClick={() => void router.invalidate()}>
        <RotateCw aria-hidden="true" />
        Reintentar
      </Button>
    </AuthLayout>
  );
}

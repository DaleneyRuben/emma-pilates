import { formatListDate } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { StatusPill } from "../../components/ui/status-pill";
import { clientEmailDeliveryQueryOptions } from "./client-email-delivery-query";

/**
 * V09-6: her address bounced and we stopped sending to it. She already has
 * an account, so only she can change it, in her app. Unread, it says
 * nothing: the rest of the file does not depend on it.
 */
export function ClientBouncedEmail({
  clientId,
  email,
}: {
  clientId: string;
  email: string;
}) {
  const { data } = useQuery(clientEmailDeliveryQueryOptions(clientId, email));
  if (data?.bounced !== true || data.bouncedAt === null) return null;
  return (
    <section className="flex flex-col items-start gap-2 rounded-tarjeta border border-borde bg-superficie p-3.5 tipo-secundario text-texto">
      <StatusPill tone="error">El correo rebotó</StatusPill>
      <p className="wrap-anywhere">
        {`El ${formatListDate(data.bouncedAt)} rebotó un correo a ${data.email}. Pídele que ponga otro en su app: Perfil, «Editar».`}
      </p>
    </section>
  );
}

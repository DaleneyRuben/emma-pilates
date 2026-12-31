import type { AdminClientDto } from "@pilates/api-contracts";
import { ChevronRight } from "../../components/ui/icons";
import { ClientPhoto } from "../../components/client-photo";

const planLine = (client: AdminClientDto): string => {
  if (client.planName === null) {
    return client.subscriptionStatus === "expired"
      ? "Plan vencido"
      : "Sin plan";
  }
  if (client.planStartsOn != null) return `${client.planName} · por empezar`;
  if (client.remainingClassAllowance === null) return client.planName;
  const left = client.remainingClassAllowance + (client.extraClasses ?? 0);
  return `${client.planName} · ${left} ${left === 1 ? "restante" : "restantes"}`;
};

/** «+591 70011001 · Mensual · 7 restantes», under her name. */
const clientLine = (client: AdminClientDto): string =>
  `${client.phone === null || client.phone.trim() === "" ? "Sin teléfono" : client.phone} · ${planLine(client)}`;

// FIX-091 (W9 B): one match, her circle, name and the line to tell her apart.
export function ClientResult({ client }: { client: AdminClientDto }) {
  return (
    <>
      <ClientPhoto name={client.name} photo={client.photo} size={40} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate tipo-titulo-fila text-texto">
          {client.name}
        </span>
        <span className="truncate tipo-secundario text-texto tabular">
          {clientLine(client)}
        </span>
      </span>
      <ChevronRight
        size={16}
        aria-hidden="true"
        className="shrink-0 text-texto"
      />
    </>
  );
}

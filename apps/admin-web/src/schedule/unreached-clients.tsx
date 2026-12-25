import {
  unreachedClientsNote,
  type UnreachedClientDto,
} from "@pilates/api-contracts";
import { whatsAppHref } from "@pilates/phone-number";
import { ClientPhoto } from "../components/client-photo";
import { Button } from "../components/ui/button";
import { MessageSquare } from "../components/ui/icons";
import { ClientPhone } from "../people/clients/client-phone";

// Idea 7 (owner, 2026-12-23): the Clients of a class or of some days just cancelled whose
// phone gets no notice, with WhatsApp and its message written. A phone that
// cannot be written to is named, without a button.
export function UnreachedClients<
  Client extends Pick<
    UnreachedClientDto,
    "clientId" | "name" | "phone" | "photo"
  >,
>({
  clients,
  messageFor,
}: {
  clients: readonly Client[];
  messageFor: (client: Client) => string;
}) {
  return (
    <>
      <p className="tipo-cuerpo text-texto">{unreachedClientsNote(clients)}</p>
      <ul className="flex flex-col lineas-suaves [--linea-desde:50px] md:rounded-tarjeta md:border md:border-borde md:bg-superficie md:px-4">
        {clients.map((client) => {
          const href = whatsAppHref(client.phone, messageFor(client));
          return (
            <li
              key={client.clientId}
              className="flex min-h-16 items-center gap-2.5 py-2.5 text-texto"
            >
              <ClientPhoto name={client.name} photo={client.photo} size={40} />
              <span className="flex min-w-0 flex-1 flex-col gap-px break-words">
                <span className="tipo-titulo-fila">{client.name}</span>
                <span className="tipo-secundario">
                  <ClientPhone phone={client.phone} />
                </span>
              </span>
              {href === null ? null : (
                <Button
                  asChild
                  variant="neutral"
                  size="sm"
                  className="shrink-0 rounded-full"
                >
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`WhatsApp a ${client.name}`}
                  >
                    <MessageSquare size={16} aria-hidden="true" />
                    WhatsApp
                  </a>
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

import {
  formatListDate,
  type AdminClientDto,
  type AdministratorSessionAvailabilityDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ClientPhoto } from "../components/client-photo";
import { LoadingNotice } from "../components/page/query-failure";
import { SidePanelBody } from "../components/panel/side-panel";
import { SearchField } from "../components/table/search-filter";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { Button } from "../components/ui/button";
import { InlineError } from "../components/ui/inline-error";
import { StatusPill } from "../components/ui/status-pill";
import { TextLink } from "../components/ui/text-link";
import { boliviaParts } from "../lib/bolivia-time";
import { classesLeft } from "../people/clients/client-columns";
import { bookingProblem, type BookingProblem } from "./booking-problems";
import {
  clientSearchQueryOptions,
  minimumClientQuery,
  useBookClient,
} from "./session-roster-queries";

/** Her circle, name and plan, as in every list of Clients. */
function ClientLine({
  client,
  startsOn = null,
  remaining = false,
}: {
  client: AdminClientDto;
  /** The day her Plan starts, when this class comes before it. */
  startsOn?: string | null;
  /** With what her plan has left, before booking it. */
  remaining?: boolean;
}) {
  const left = client.remainingClassAllowance;
  return (
    <>
      <ClientPhoto name={client.name} photo={client.photo} size={40} />
      <span className="flex min-w-0 flex-1 flex-col gap-px break-words text-texto">
        <span className="tipo-titulo-fila">{client.name}</span>
        <span className="tipo-secundario">
          {startsOn !== null
            ? `Empieza el ${formatListDate(startsOn)}`
            : (client.planName ?? client.email)}
          {remaining && client.planName !== null && left !== null
            ? ` · le quedan ${classesLeft(left, client.originalClassAllowance, client.extraClasses)}`
            : null}
        </span>
      </span>
    </>
  );
}

/** W1-reservar: the day her Plan starts when the class comes before it. */
const startsAfter = (client: AdminClientDto, classStartsAt: string) =>
  client.planStartsOn != null &&
  boliviaParts(classStartsAt).date < client.planStartsOn
    ? client.planStartsOn
    : null;

const canBook = (client: AdminClientDto) =>
  client.subscriptionStatus === "active";

function ClientResults({
  q,
  classStartsAt,
  onPick,
}: {
  q: string;
  classStartsAt: string;
  onPick: (client: AdminClientDto) => void;
}) {
  const results = useQuery(clientSearchQueryOptions(q));
  if (q.length < minimumClientQuery) return null;
  if (results.isPending) {
    return (
      <LoadingNotice rows={2} written>
        Buscando…
      </LoadingNotice>
    );
  }
  if (results.isError) {
    return <InlineError>No pudimos buscar. Inténtalo de nuevo.</InlineError>;
  }
  if (results.data.items.length === 0) {
    return (
      <NeutralNotice icon="info">
        No encontramos clientas con esa búsqueda.
      </NeutralNotice>
    );
  }
  return (
    <ul className="flex flex-col lineas-suaves [--linea-desde:50px] md:rounded-tarjeta md:border md:border-borde md:bg-superficie md:px-4">
      {results.data.items.map((client) => (
        <li key={client.id} className="flex min-h-12 items-center gap-2.5 py-2">
          <ClientLine
            client={client}
            startsOn={startsAfter(client, classStartsAt)}
          />
          {startsAfter(client, classStartsAt) !== null ? (
            <StatusPill tone="neutral">Por empezar</StatusPill>
          ) : canBook(client) ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onPick(client)}
            >
              Elegir<span className="sr-only"> a {client.name}</span>
            </Button>
          ) : (
            <StatusPill tone="neutral">Sin plan activo</StatusPill>
          )}
        </li>
      ))}
    </ul>
  );
}

// WEB-039 (board P02, «Reservar a una clienta»): search the studio's
// Clients, pick one, confirm. A full class sends her to the Waitlist.
export function BookClientForm({
  session,
  branchId,
  full,
  nextPosition,
  onBooked,
  onChooseAnotherClass,
}: {
  session: AdministratorSessionAvailabilityDto;
  branchId: string;
  full: boolean;
  nextPosition: number;
  onBooked: (notice: string) => void;
  /** 337i: a refused booking goes back to the week to pick another class. */
  onChooseAnotherClass: () => void;
}) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<AdminClientDto | null>(null);
  const [failure, setFailure] = useState<BookingProblem | null>(null);
  const book = useBookClient(session.id, branchId);

  const confirm = async (client: AdminClientDto) => {
    setFailure(null);
    try {
      await book.mutateAsync({ clientId: client.id, waitlist: full });
      onBooked(
        full
          ? `${client.name} quedó en la lista de espera.`
          : `${client.name} quedó reservada.`,
      );
    } catch (error) {
      setFailure(bookingProblem(error, client.name));
    }
  };

  const pickAnother = () => {
    setFailure(null);
    setPicked(null);
  };

  const placed = full ? (
    <NeutralNotice icon="info" still>
      La clase está llena: la clienta entra a la lista de espera en el puesto{" "}
      {nextPosition}.
    </NeutralNotice>
  ) : null;

  return (
    <SidePanelBody>
      {picked === null ? (
        <>
          {placed}
          <SearchField
            label="Buscar clienta"
            placeholder="Nombre, correo o teléfono"
            value={q}
            onChange={setQ}
          />
          <ClientResults
            q={q.trim()}
            classStartsAt={session.startsAt}
            onPick={setPicked}
          />
        </>
      ) : (
        <div className="flex flex-col gap-3 rounded-tarjeta border border-borde bg-superficie p-4 text-texto">
          <div className="flex items-center gap-2.5">
            <ClientLine client={picked} remaining />
          </div>
          <p className="tipo-cuerpo">
            {full
              ? `¿Agregar a ${picked.name} a la lista de espera?`
              : `¿Reservar a ${picked.name} en esta clase?`}
          </p>
          {failure?.refused === true ? (
            // Follow-ups 337i and 337j (Option A): the refusal once, in one
            // neutral line, and one way on; no grey «Confirmar la reserva».
            <>
              <NeutralNotice icon="info">{failure.text}</NeutralNotice>
              <Button
                variant="outline"
                className="min-[700px]:self-start"
                onClick={onChooseAnotherClass}
              >
                Elegir otra clase
              </Button>
            </>
          ) : (
            <>
              {placed}
              {failure === null ? null : (
                <InlineError>{failure.text}</InlineError>
              )}
              <div className="flex flex-col gap-2.5 min-[700px]:flex-row min-[700px]:flex-wrap min-[700px]:items-center">
                <Button
                  busy={book.isPending}
                  onClick={() => void confirm(picked)}
                >
                  {full ? "Agregar a la lista" : "Confirmar la reserva"}
                </Button>
                <TextLink onClick={pickAnother}>Elegir otra</TextLink>
              </div>
            </>
          )}
        </div>
      )}
      {failure?.refused === true ? null : (
        <NeutralNotice icon="info" still>
          {full
            ? "Si se libera un lugar, entra sola y le llega el aviso."
            : "La reserva usa una clase de su plan y le llega el aviso como si reservara ella."}
        </NeutralNotice>
      )}
    </SidePanelBody>
  );
}

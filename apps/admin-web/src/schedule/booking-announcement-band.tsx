import {
  formatListDate,
  type BookingAnnouncementDto,
  type ClientWithoutNoticesDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ClientPhoto } from "../components/client-photo";
import { Button } from "../components/ui/button";
import { ConfirmDialog } from "../components/ui/confirm-dialog";
import { Check, Info, MessageSquare } from "../components/ui/icons";
import { InlineError } from "../components/ui/inline-error";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { TextLink } from "../components/ui/text-link";
import { boliviaParts } from "../lib/bolivia-time";
import { isCompletePhone } from "../lib/complete-phone";
import { ClientPhone } from "../people/clients/client-phone";
import { whatsAppHref } from "../people/contact-alerts/contact-alert-copy";
import { useAdminRole } from "../session/admin-role";
import { studioRulesQueryOptions } from "../studio-rules/studio-rules-queries";
import {
  buyersLine,
  firstWeekLine,
  withoutNoticesLine,
} from "./booking-announcement-copy";
import {
  bookingAnnouncementQueryOptions,
  useAnnounceBooking,
} from "./booking-announcement-queries";

/**
 * Horario before the opening (owner, 2026-12-23, boards AP): only the
 * Administrator reads and sends the announcement; anybody else is told that
 * Clients cannot book yet. A failed read hides the strip, never the week.
 */
export function BookingAnnouncementBand() {
  return useAdminRole() === "administrator" ? (
    <AdministratorBand />
  ) : (
    <InformationLine />
  );
}

function InformationLine() {
  const rules = useQuery(studioRulesQueryOptions());
  if (rules.data?.bookingOpen !== false) return null;
  return (
    <NeutralNotice icon="info" still>
      <strong className="tipo-boton-chico">
        Las clientas todavía no pueden reservar.
      </strong>
    </NeutralNotice>
  );
}

function AdministratorBand() {
  const query = useQuery(bookingAnnouncementQueryOptions());
  const announce = useAnnounceBooking();
  const [dialog, setDialog] = useState<"confirm" | "write" | null>(null);
  const announcement = query.data;
  if (announcement === undefined) return null;
  // Nothing to announce: open already, or no opening date yet.
  if (announcement.openingDate === null) return <InformationLine />;
  const { firstWeekClasses, buyers, withoutNotices } = announcement;
  const send = () =>
    announce.mutate(undefined, {
      onSuccess: (sent) =>
        setDialog(sent.withoutNotices.length === 0 ? null : "write"),
    });
  const close = () => {
    setDialog(null);
    announce.reset();
  };

  return (
    <>
      <Strip
        announcement={announcement}
        openingDate={announcement.openingDate}
        onAnnounce={() => setDialog("confirm")}
        onWrite={() => setDialog("write")}
      />
      <ConfirmDialog
        open={dialog === "confirm"}
        onOpenChange={(open) => (open ? undefined : close())}
        title="¿Avisar que ya pueden reservar?"
        confirmLabel="Sí, avisar"
        tone="primary"
        busy={announce.isPending}
        onConfirm={send}
      >
        <p>
          {[
            "Las clientas verán el horario y podrán reservar.",
            ...(buyers === 0 ? [] : [buyersLine(buyers)]),
            firstWeekLine(firstWeekClasses),
          ].join(" ")}
        </p>
        {announce.isError ? (
          <InlineError>
            No pudimos enviar el aviso. Inténtalo de nuevo.
          </InlineError>
        ) : null}
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === "write"}
        onOpenChange={(open) => (open ? undefined : close())}
        title="Las clientas ya ven el horario"
        confirmLabel="Listo"
        tone="primary"
        onConfirm={close}
      >
        <p>{withoutNoticesLine(withoutNotices.map(({ name }) => name))}</p>
        <ul className="flex flex-col lineas-suaves rounded-control border border-borde px-3">
          {withoutNotices.map((client) => (
            <WriteRow key={client.clientId} client={client} />
          ))}
        </ul>
      </ConfirmDialog>
    </>
  );
}

function Strip({
  announcement,
  openingDate,
  onAnnounce,
  onWrite,
}: {
  announcement: BookingAnnouncementDto;
  openingDate: string;
  onAnnounce: () => void;
  onWrite: () => void;
}) {
  const { announcedAt, firstWeekClasses, withoutNotices } = announcement;
  if (announcedAt !== null) {
    return (
      <StripBox
        icon={Check}
        strong={`Avisaste el ${formatListDate(boliviaParts(announcedAt).date)}.`}
        text="Las clientas ya ven el horario."
        action={
          withoutNotices.length === 0 ? null : (
            <TextLink className="max-md:ml-[26px]" onClick={onWrite}>
              Escribir a {withoutNotices.length} sin avisos
            </TextLink>
          )
        }
      />
    );
  }
  const waiting = "Las clientas todavía no ven el horario.";
  return firstWeekClasses === 0 ? (
    <StripBox
      icon={Info}
      strong={waiting}
      text={`Carga la semana del ${formatListDate(openingDate)} para avisarles.`}
    />
  ) : (
    <StripBox
      icon={Info}
      strong={waiting}
      text={firstWeekLine(firstWeekClasses)}
      action={
        <Button className="max-[699.98px]:w-full" onClick={onAnnounce}>
          Avisar que ya pueden reservar
        </Button>
      }
    />
  );
}

// The neutral notice's box, with room for what it asks: at the right from
// the landscape tablet on, under the words before that.
function StripBox({
  icon: Glyph,
  strong,
  text,
  action = null,
}: {
  icon: typeof Info;
  strong: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <section
      aria-label="Aviso de apertura"
      className="flex flex-col gap-2.5 rounded-control border border-borde bg-superficie px-3 py-2.5 tipo-compacto text-texto min-[700px]:flex-row min-[700px]:items-center"
    >
      <p className="flex min-w-0 flex-1 items-start gap-2">
        <Glyph
          size={18}
          strokeWidth={1.7}
          aria-hidden="true"
          className="mt-px shrink-0"
        />
        <span className="min-w-0 flex-1">
          <strong className="tipo-boton-chico">{strong}</strong> {text}
        </span>
      </p>
      {action}
    </section>
  );
}

function WriteRow({ client }: { client: ClientWithoutNoticesDto }) {
  const href =
    client.phone !== null && isCompletePhone(client.phone)
      ? whatsAppHref(client.phone)
      : null;
  return (
    <li className="flex items-center gap-3 py-2.5">
      <ClientPhoto name={client.name} photo={client.photo} size={36} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="tipo-boton-chico">{client.name}</span>
        <span className="tipo-compacto">
          <ClientPhone phone={client.phone} />
        </span>
      </span>
      {href === null ? null : (
        <Button asChild variant="neutral" size="sm">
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
}

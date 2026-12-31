import {
  type ClientEmailDeliveryDto,
  type ClientInvitationDto,
  formatListDate,
  getClientEmailDelivery,
  getClientInvitation,
  getGetClientEmailDeliveryQueryKey,
  getGetClientInvitationQueryKey,
  resendClientInvitation,
} from "@pilates/api-contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mail, RefreshCw } from "../../components/ui/icons";
import { useState } from "react";
import { adminFetch } from "../../api/fetcher";
import { isApiError } from "../../api/problem";
import { Button } from "../../components/ui/button";
import { InlineError } from "../../components/ui/inline-error";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { StatusPill } from "../../components/ui/status-pill";
import { EmailLimitNotice } from "../staff/staff-email-limit";
import { isAccountEmailLimit } from "../staff/staff-problems";
import { useEmailLimit } from "../staff/use-email-limit";

type Result = { ok: boolean; message: string };

// Walkthrough finding 95, as in the Staff app: a lapsed link «venció».
const expiryLine = (expiresAt: string | null | undefined): string | null => {
  if (!expiresAt) return null;
  const verb = new Date(expiresAt).getTime() <= Date.now() ? "venció" : "vence";
  return `El enlace ${verb} el ${formatListDate(expiresAt)}.`;
};

/**
 * A staff-created Account still waiting for activation, a card over
 * the file with the Staff app's «Reenviar enlace» (S06). The resend is offered
 * only while her invitation can be read, so a self-registered Client
 * waiting for verification shows the notice alone.
 */
export function ClientPendingActivation({ clientId }: { clientId: string }) {
  const queryClient = useQueryClient();
  const queryKey = getGetClientInvitationQueryKey(clientId);
  const invitation = useQuery({
    queryKey,
    queryFn: async ({ signal }) =>
      (await getClientInvitation(clientId, { signal }, adminFetch))
        .data as ClientInvitationDto,
    staleTime: 0,
  });
  // Walkthrough n.º 2 (RW-clientas-ficha-correo-rebotado): Resend reported a
  // hard bounce, so the notice says so; unreadable, it stays «Pendiente».
  const delivery = useQuery({
    queryKey: getGetClientEmailDeliveryQueryKey(clientId),
    queryFn: async ({ signal }) =>
      (await getClientEmailDelivery(clientId, { signal }, adminFetch))
        .data as ClientEmailDeliveryDto,
    staleTime: 0,
  });
  const bounced = delivery.data?.bounced === true;
  const resend = useMutation({
    mutationFn: async () =>
      (await resendClientInvitation(clientId, undefined, adminFetch))
        .data as ClientInvitationDto,
  });
  const limit = useEmailLimit();
  const [result, setResult] = useState<Result | null>(null);

  const send = async () => {
    setResult(null);
    try {
      const renewed = await resend.mutateAsync();
      queryClient.setQueryData(queryKey, renewed);
      setResult({
        ok: true,
        message: "Enviamos un nuevo enlace de activación.",
      });
    } catch (error) {
      if (isAccountEmailLimit(error)) {
        limit.start("account", error.problem.retryAfterSeconds ?? 0);
        return;
      }
      if (isApiError(error) && error.code === "email_throttled") {
        limit.start("recipient", error.problem.retryAfterSeconds ?? 0);
        return;
      }
      setResult({
        ok: false,
        message:
          isApiError(error) && error.code === "client_invitation_not_found"
            ? "Ya activó su cuenta o la invitación ya no existe; vuelve a abrir la ficha."
            : "No pudimos reenviar el enlace. Inténtalo de nuevo.",
      });
    }
  };

  // She registered herself: her password exists, only her email is unconfirmed.
  const unconfirmed =
    isApiError(invitation.error) &&
    invitation.error.code === "client_verification_pending";
  const expiry = expiryLine(invitation.data?.activationExpiresAt);
  // A 4xx means there is no invitation to follow up (a self-registered
  // Client, or one already activated); anything else can be read again.
  const unreadable =
    invitation.isError &&
    !(
      isApiError(invitation.error) &&
      invitation.error.status < 500 &&
      invitation.error.status > 0
    );

  return (
    // RW-clientas-ficha-pendiente / -correo-rebotado: the state as a tag
    // above its line, a bounce in red.
    <section className="flex flex-col items-start gap-2 rounded-tarjeta border border-borde bg-superficie p-3.5 tipo-secundario text-texto">
      {bounced ? (
        <StatusPill tone="error">El correo rebotó</StatusPill>
      ) : (
        <StatusPill tone="accion">Pendiente de activación</StatusPill>
      )}
      <p>
        {bounced
          ? `No pudimos entregar el correo de activación a ${delivery.data?.email}: esa dirección no existe. Confirma el correo con la clienta.`
          : unconfirmed
            ? "Todavía no confirmó su correo."
            : "Todavía no abrió el enlace del correo para crear su contraseña."}
      </p>
      {expiry === null || bounced ? null : <p>{expiry}</p>}
      {result === null ? null : result.ok ? (
        <NeutralNotice icon="check">{result.message}</NeutralNotice>
      ) : (
        <InlineError>{result.message}</InlineError>
      )}
      <EmailLimitNotice limit={limit} apart />
      {invitation.data === undefined || bounced ? null : (
        <Button
          variant="neutral"
          size="sm"
          disabled={resend.isPending || limit.seconds > 0}
          busy={resend.isPending}
          onClick={() => void send()}
        >
          <Mail aria-hidden="true" />
          Reenviar enlace
        </Button>
      )}
      {unreadable ? (
        <>
          <InlineError>
            No pudimos comprobar su enlace de activación.
          </InlineError>
          <Button
            variant="neutral"
            size="sm"
            busy={invitation.isFetching}
            onClick={() => void invitation.refetch()}
          >
            <RefreshCw aria-hidden="true" />
            Reintentar
          </Button>
        </>
      ) : null}
    </section>
  );
}

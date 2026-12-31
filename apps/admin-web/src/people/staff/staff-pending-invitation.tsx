import { formatListDate } from "@pilates/api-contracts";
import type { StaffMemberDto } from "@pilates/api-contracts";
import { useId, useState } from "react";
import { isApiError } from "../../api/problem";
import { Button } from "../../components/ui/button";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { Input } from "../../components/ui/input";
import { Mail, X } from "../../components/ui/icons";
import { InlineError } from "../../components/ui/inline-error";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { closeButtonClass } from "../../components/ui/sheet";
import { TextLink } from "../../components/ui/text-link";
import { EmailLimitNotice } from "./staff-email-limit";
import { Label } from "../../components/ui/label";
import { StatusPill } from "../../components/ui/status-pill";
import { boliviaParts } from "../../lib/bolivia-time";
import { cn } from "../../lib/cn";
import type { EmailLimit } from "./use-email-limit";
import { isAccountEmailLimit, staffProblem } from "./staff-problems";
import { useStaffChange } from "./staff-queries";

type Result = { ok: true; message: string } | { ok: false; message: string };

/** Its last link no longer opens: past its date, or replaced (3-A7-01). */
const isLapsed = (expiresAt: string | null | undefined): boolean =>
  !expiresAt || new Date(expiresAt).getTime() <= Date.now();

/**
 * AW24's pending invitation (follow-ups 35, 36 and 345): the address with
 * «Cambiar correo», the two lifetimes apart, «Reenviar enlace» and the
 * server's wait (`limit`) over it.
 */
export function PendingInvitation({
  limit,
  member,
}: {
  limit: EmailLimit;
  member: StaffMemberDto;
}) {
  const change = useStaffChange();
  const fieldId = useId();
  const [email, setEmail] = useState(member.email);
  const [expiresAt, setExpiresAt] = useState(member.activationExpiresAt);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(member.email);
  const [result, setResult] = useState<Result | null>(null);
  const lapsed = isLapsed(expiresAt);
  const waiting = limit.seconds > 0;
  const accountWaiting = waiting && limit.lane === "account";

  const run = async (
    work: () => Promise<StaffMemberDto>,
    sentTo: (updated: StaffMemberDto) => string,
  ) => {
    setResult(null);
    try {
      const updated = await work();
      // A new address has its own recipient lane: the old wait no longer applies.
      limit.start(limit.lane, 0);
      setEmail(updated.email);
      setExpiresAt(updated.activationExpiresAt);
      setEditing(false);
      setResult({
        ok: true,
        message: `Enviamos un enlace nuevo a ${sentTo(updated)}.`,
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
      setResult({ ok: false, message: staffProblem(error).message });
    }
  };

  const resend = () =>
    run(
      () => change.mutateAsync({ kind: "resend", staffMemberId: member.id }),
      (updated) => updated.email,
    );

  const correct = () =>
    run(
      () =>
        change.mutateAsync({
          kind: "correctEmail",
          staffMemberId: member.id,
          email: draft.trim(),
        }),
      (updated) => updated.email,
    );

  return (
    <>
      <div className="flex flex-col items-start gap-1.5 text-texto">
        <div className="flex w-full items-center gap-2">
          <span className="tipo-compacto-500">Correo electrónico</span>
          <StatusPill tone="accion">Pendiente de activación</StatusPill>
          {editing ? (
            <button
              type="button"
              aria-label="Cerrar la edición"
              onClick={() => setEditing(false)}
              className={cn(closeButtonClass, "-my-3 -mr-2 ml-auto")}
            >
              <X size={22} aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <span className="tipo-compacto break-all">{email}</span>
        {editing ? (
          <div className="mt-1.5 flex w-full flex-col items-start gap-1.5">
            <Label htmlFor={fieldId}>Nuevo correo</Label>
            <Input
              id={fieldId}
              type="email"
              autoComplete="email"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <p className="tipo-secundario">
              {`Los enlaces enviados a ${email} dejarán de funcionar; enviaremos uno nuevo de 7 días.`}
            </p>
            <Button
              variant="neutral"
              size="sm"
              disabled={change.isPending || accountWaiting}
              busy={
                change.isPending && change.variables?.kind === "correctEmail"
              }
              onClick={() => void correct()}
            >
              Guardar correo
            </Button>
          </div>
        ) : (
          <TextLink
            onClick={() => {
              setDraft(email);
              setResult(null);
              setEditing(true);
            }}
          >
            Cambiar correo
          </TextLink>
        )}
      </div>
      {lapsed ? (
        <InlineError still>
          El último enlace ya no es válido; envía uno nuevo.
        </InlineError>
      ) : null}
      <NeutralNotice icon="info" still>
        {`${
          lapsed
            ? ""
            : `El enlace vence el ${formatListDate(boliviaParts(expiresAt ?? "").date)}. `
        }${
          member.hasUpcomingClasses === true
            ? "Tiene clases asignadas: su invitación no se elimina hasta que las cambies de instructora en Horario."
            : "Si no activa su cuenta en 30 días desde el último envío o cambio, la invitación se elimina. Es distinto de los 7 días de cada enlace."
        }`}
      </NeutralNotice>
      <EmailLimitNotice limit={limit} />
      {result === null ? null : result.ok ? (
        <NeutralNotice icon="check">{result.message}</NeutralNotice>
      ) : (
        <InlineError>{result.message}</InlineError>
      )}
      <div>
        <Button
          variant="neutral"
          size="sm"
          disabled={change.isPending || waiting}
          busy={change.isPending && change.variables?.kind === "resend"}
          onClick={() => void resend()}
        >
          <Mail size={16} aria-hidden="true" />
          Reenviar enlace
        </Button>
      </div>
    </>
  );
}

/** AW24 «Cancelar invitación»: not a deactivation, only before activating. */
export function CancelInvitationAction({
  member,
  onDone,
  onFailure,
}: {
  member: StaffMemberDto;
  onDone: (notice: string) => void;
  onFailure: (message: string) => void;
}) {
  const change = useStaffChange();
  const [confirming, setConfirming] = useState(false);

  const cancel = async () => {
    try {
      await change.mutateAsync({
        kind: "cancelInvitation",
        staffMemberId: member.id,
      });
      setConfirming(false);
      onDone(`Cancelamos la invitación de ${member.name}.`);
    } catch (error) {
      setConfirming(false);
      // V07-14: no Branch is being taken away here, only the invitation.
      onFailure(
        isApiError(error) && error.code === "trainer_has_upcoming_sessions"
          ? "Todavía tiene clases asignadas. Cámbiales la instructora en Horario y vuelve a intentarlo."
          : staffProblem(error).message,
      );
    }
  };

  return (
    <>
      <Button variant="destructive" onClick={() => setConfirming(true)}>
        Cancelar invitación
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`¿Cancelar la invitación de ${member.name}?`}
        confirmLabel="Sí, cancelar invitación"
        busy={change.isPending}
        onConfirm={() => void cancel()}
      >
        <p>
          Se anularán los enlaces enviados, se liberará el correo y el miembro
          pendiente dejará de aparecer en Personal. Esto no desactiva a nadie
          que ya haya activado su cuenta.
        </p>
      </ConfirmDialog>
    </>
  );
}

import { formatListDate } from "@pilates/api-contracts";
import type {
  StaffMemberDto,
  StaffPendingEmailDto,
} from "@pilates/api-contracts";
import { useState } from "react";
import type { Control } from "react-hook-form";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/form/form";
import { Button } from "../../components/ui/button";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { Mail } from "../../components/ui/icons";
import { InlineError } from "../../components/ui/inline-error";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { TextLink } from "../../components/ui/text-link";
import { EmailLimitNotice } from "./staff-email-limit";
import { Input } from "../../components/ui/input";
import { boliviaParts, formatDayMonth } from "../../lib/bolivia-time";
import { isApiError } from "../../api/problem";
import type { StaffFormInput, StaffFormOutput } from "./staff-form-schema";
import { isAccountEmailLimit, staffProblem } from "./staff-problems";
import { firstName, sameEmail } from "./staff-format";
import { useStaffChange } from "./staff-queries";
import type { EmailLimit } from "./use-email-limit";

// FIX-039 (DES-012, proposal A «Campo y confirmar al guardar», owner
// 2026-11-06): an active member's login email is a field; a new address is
// confirmed in a dialog on «Guardar», a link goes to it and a notice to the
// current one, and the login changes only when the link is opened.

/** «vie 6 de noviembre a las 11:40», in La Paz. */
const linkDeadline = (instant: string): string => {
  const { date, time } = boliviaParts(instant);
  const weekday = formatListDate(date).split(" ")[0] ?? "";
  return `${weekday} ${formatDayMonth(date)} a las ${time}`;
};

export function ActiveEmailField({
  control,
  current,
  name,
  typed,
}: {
  control: Control<StaffFormInput, unknown, StaffFormOutput>;
  current: string;
  name: string;
  typed: string;
}) {
  return (
    <FormField
      control={control}
      name="email"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Correo electrónico</FormLabel>
          <FormControl>
            <Input type="email" autoComplete="off" {...field} />
          </FormControl>
          {sameEmail(typed, current) ? null : (
            <p className="tipo-secundario text-texto">
              {`Al guardar, le enviamos un enlace a este correo. Cambia cuando ${firstName(name)} lo abra.`}
            </p>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function EmailChangeDialog({
  busy,
  member,
  newEmail,
  onConfirm,
  onOpenChange,
  open,
}: {
  busy: boolean;
  member: StaffMemberDto;
  newEmail: string;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) {
  const first = firstName(member.name);
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`¿Cambiar el correo de ${first}?`}
      confirmLabel="Enviar enlace"
      tone="primary"
      busy={busy}
      onConfirm={onConfirm}
    >
      <p>
        {`Le enviaremos un enlace a ${newEmail}. El correo cambia cuando ${first} lo abra; hasta entonces sigue entrando con ${member.email}.`}
      </p>
      <p>{`También le avisamos a ${member.email}.`}</p>
    </ConfirmDialog>
  );
}

type Result = { ok: boolean; message: string };

/** The change waiting for the new address, with its two actions. */
export function PendingEmailChange({
  limit,
  member,
  onCancelled,
  onResent,
  pending,
}: {
  limit: EmailLimit;
  member: StaffMemberDto;
  onCancelled: () => void;
  onResent: (pending: StaffPendingEmailDto | null) => void;
  pending: StaffPendingEmailDto;
}) {
  const change = useStaffChange();
  const [result, setResult] = useState<Result | null>(null);
  const title = `Esperando que ${firstName(member.name)} confirme`;
  const waiting = limit.seconds > 0;

  const run = async (kind: "resendEmailChange" | "cancelEmailChange") => {
    setResult(null);
    try {
      const updated = await change.mutateAsync({
        kind,
        staffMemberId: member.id,
      });
      if (kind === "cancelEmailChange") {
        onCancelled();
        return;
      }
      onResent(updated.pendingEmail);
      setResult({
        ok: true,
        message: "Enviamos otro enlace. Solo sirve el más reciente.",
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

  return (
    <section
      aria-label={title}
      className="flex flex-col gap-2 rounded-tarjeta border border-borde bg-superficie-hundida p-3.5 text-texto"
    >
      <p className="tipo-titulo-fila">{title}</p>
      <p className="tipo-compacto break-words">
        {`Enviamos un enlace a ${pending.email}. Hasta que lo abra, sigue entrando con ${member.email}.`}
      </p>
      <p className="tipo-secundario">
        {`El enlace vence el ${linkDeadline(pending.expiresAt)}.`}
      </p>
      {result === null ? null : result.ok ? (
        <NeutralNotice icon="check">{result.message}</NeutralNotice>
      ) : (
        <InlineError>{result.message}</InlineError>
      )}
      <EmailLimitNotice limit={limit} />
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          variant="neutral"
          size="sm"
          disabled={change.isPending || waiting}
          busy={
            change.isPending && change.variables?.kind === "resendEmailChange"
          }
          onClick={() => void run("resendEmailChange")}
        >
          <Mail size={16} aria-hidden="true" />
          Reenviar enlace
        </Button>
        <TextLink
          danger
          disabled={change.isPending}
          onClick={() => void run("cancelEmailChange")}
        >
          Cancelar cambio
        </TextLink>
      </div>
    </section>
  );
}

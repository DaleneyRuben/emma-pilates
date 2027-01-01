import {
  formatListDate,
  type AdministratorSessionAvailabilityDto,
  type SessionCancellationDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "../components/ui/button";
import { ConfirmDialog } from "../components/ui/confirm-dialog";
import { Bell, Info, Users } from "../components/ui/icons";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { boliviaParts } from "../lib/bolivia-time";
import { formatCancellationWindow } from "../studio-rules/studio-rules-format";
import {
  studioRulesQueryOptions,
  studioSettingsQueryOptions,
} from "../studio-rules/studio-rules-queries";
import { ClassToEnd, Consequences } from "./class-to-end";
import { cancelledNotice } from "./schedule-notices";
import { scheduleProblem } from "./schedule-problems";
import { useScheduleChange } from "./use-schedule-change";

// The window comes from the Studio Settings (BKM-004); while it is unknown
// the row leaves it out rather than guess.
const consequences = (
  session: AdministratorSessionAvailabilityDto,
  cancellationWindowMinutes: number | undefined,
) => {
  if (session.bookedCount === 0 && session.waitlistCount === 0) {
    return [
      {
        icon: Info,
        text: "No tiene reservas. Se cancela y desaparece de la app.",
      },
    ];
  }
  const bookings =
    session.bookedCount === 1
      ? "Se cancela la reserva y la clienta recupera su clase"
      : `Se cancelan las ${session.bookedCount} reservas y cada clienta recupera su clase`;
  const single = session.bookedCount === 1;
  const waiting =
    session.waitlistCount === 1
      ? "la persona en lista de espera"
      : `las ${session.waitlistCount} personas en lista de espera`;
  const notice = `El aviso queda en ${single ? "su app" : "la app de cada una"}${
    session.waitlistCount === 0
      ? ""
      : ` y ${single ? "en la de" : "de"} ${waiting}`
  }.`;
  const window =
    cancellationWindowMinutes === undefined
      ? ""
      : `, aunque falten menos de ${formatCancellationWindow(cancellationWindowMinutes).replaceAll(" ", "\u00a0")}`;
  return [
    { icon: Users, text: `${bookings}${window}.` },
    { icon: Bell, text: notice },
    { icon: Info, text: "No se puede deshacer." },
  ];
};

type MinimumCheck = { minimumBookings: number; leadMinutes: number };

// The Studio Rule's minimum check (BKM-004): a Session below the minimum is
// cancelled by the system before it starts. While the rules are unknown the
// sentence leaves the numbers out and shows only for an empty Session.
const minimumNote = (
  bookedCount: number,
  check: MinimumCheck | undefined,
): string | null => {
  if (check === undefined) {
    return bookedCount === 0
      ? "Si no llega al mínimo de reservas, el sistema la cancela sola antes de empezar."
      : null;
  }
  if (bookedCount >= check.minimumBookings) return null;
  const minimum =
    check.minimumBookings === 1
      ? "1 reserva"
      : `${check.minimumBookings} reservas`;
  return `Si no llega a ${minimum}, el sistema la cancela sola ${formatCancellationWindow(check.leadMinutes)} antes de empezar.`;
};

// AW03 and S14: cancelling a Session that has not started (FIX-027). Every
// Booking is refunded, even inside the Cancellation Window, and booked and
// waitlisted Clients are notified; an empty Session simply leaves the apps.
// When some phone gets no notice, `onUnreached` keeps the class open to write
// to them (idea 7); a server before 1.7.0 does not say.
export function CancelSessionAction({
  session,
  branchId,
  onDone,
  onUnreached,
  onFailure,
}: {
  session: AdministratorSessionAvailabilityDto;
  branchId: string;
  onDone: (notice: string) => void;
  onUnreached: (result: SessionCancellationDto) => void;
  onFailure: (message: string) => void;
}) {
  const change = useScheduleChange(branchId);
  const studioRules = useQuery(studioRulesQueryOptions());
  const settings = useQuery(studioSettingsQueryOptions());
  const start = boliviaParts(session.startsAt);
  const [weekday = "", day = "", month] = formatListDate(start.date).split(" ");
  const [confirming, setConfirming] = useState(false);
  const note = minimumNote(
    session.bookedCount,
    settings.data === undefined
      ? undefined
      : {
          minimumBookings: settings.data.minimumBookings,
          leadMinutes: settings.data.minimumBookingsCheckLeadMinutes,
        },
  );

  const cancel = async () => {
    try {
      const outcome = await change.mutateAsync({
        kind: "cancel-session",
        sessionId: session.id,
      });
      setConfirming(false);
      if (outcome.kind === "cancel-session") {
        const { result } = outcome;
        const unreached:
          SessionCancellationDto["unreachedClients"] | undefined =
          result.unreachedClients;
        if (unreached !== undefined && unreached.length > 0)
          onUnreached(result);
        else onDone(cancelledNotice(result.affectedBookings));
      }
    } catch (error) {
      setConfirming(false);
      onFailure(scheduleProblem(error).message);
    }
  };

  return (
    <>
      {note === null ? null : (
        <NeutralNotice icon="info" still>
          {note}
        </NeutralNotice>
      )}
      <Button
        variant="destructive"
        className="min-[700px]:self-start"
        onClick={() => setConfirming(true)}
      >
        Cancelar esta clase
      </Button>
      <ConfirmDialog
        open={confirming}
        // The answer names whom to write to only once: wait for it here.
        onOpenChange={(open) => {
          if (!change.isPending) setConfirming(open);
        }}
        title="¿Cancelar esta clase?"
        confirmLabel="Sí, cancelar la clase"
        busy={change.isPending}
        onConfirm={() => void cancel()}
      >
        <ClassToEnd
          day={{ above: weekday, large: day, below: month }}
          name={session.classTypeName}
          hours={`${start.time} – ${boliviaParts(session.endsAt).time}`}
          trainer={session.trainerName}
        />
        <Consequences
          rows={consequences(
            session,
            studioRules.data?.cancellationWindowMinutes,
          )}
        />
      </ConfirmDialog>
    </>
  );
}

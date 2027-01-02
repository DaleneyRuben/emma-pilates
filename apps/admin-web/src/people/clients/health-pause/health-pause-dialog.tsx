import { Facts } from "../../../components/ui/facts";
import { studioRulesQueryOptions } from "../../../studio-rules/studio-rules-queries";
import type {
  ClientHealthPausesDto,
  HealthPauseDto,
  HealthPausePreviewDto,
} from "@pilates/api-contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useIdempotencyKey } from "../../../api/idempotency-key";
import { SummaryRows } from "../../../components/panel/summary-rows";
import { Button } from "../../../components/ui/button";
import { ConfirmDialog } from "../../../components/ui/confirm-dialog";
import { InlineError } from "../../../components/ui/inline-error";
import { NeutralNotice } from "../../../components/ui/neutral-notice";
import { boliviaToday } from "../../../lib/bolivia-time";
import { formatDayCount, formatDayRange } from "../../../lib/day-range";
import { PauseEffectRows } from "../../../plan-pause/pause-effect-rows";
import { healthPauseEffects } from "../../../plan-pause/pause-effects";
import { useAdminRole } from "../../../session/admin-role";
import {
  blockedLine,
  canBookFromLine,
  firstNameOf,
  pauseRefusal,
  rulesFor,
  wasChanged,
} from "./health-pause-copy";
import {
  healthPausesQueryOptions,
  readPausePreview,
  sendChange,
  sendGrant,
  type PauseDates,
} from "./health-pause-queries";
import { PauseDatesFields } from "./pause-dates-fields";
import { checkDraft, draftOf } from "./pause-draft";
import { PauseLoading } from "./pause-loading";

type DialogProps = {
  clientId: string;
  clientName: string;
  /** The pause being changed; left out for a new one. */
  pause?: HealthPauseDto;
  onClose: () => void;
  /** Saved: whether she was told. */
  onSaved: (notified: boolean) => void;
};

/** The two dates, then what they do (RW-pausa-salud-fechas, -revisar). */
function PauseSteps({
  clientId,
  clientName,
  pause,
  rules,
  failure,
  onFailure: setFailure,
  onRefused,
  onClose,
  onSaved,
}: DialogProps & {
  rules: ClientHealthPausesDto;
  /** Kept outside, so it survives another version of the pause. */
  failure: string | null;
  onFailure: (failure: string | null) => void;
  onRefused: (error: unknown) => void;
}) {
  const queryClient = useQueryClient();
  const keyFor = useIdempotencyKey();
  const studioRules = useQuery(studioRulesQueryOptions()).data;
  const today = boliviaToday();
  const changing = pause !== undefined;
  const [draft, setDraft] = useState(() => draftOf(pause));
  const [review, setReview] = useState<{
    dates: PauseDates;
    preview: HealthPausePreviewDto;
  } | null>(null);
  const check = checkDraft(draft, rules, pause, today);

  const look = useMutation({
    mutationFn: (dates: PauseDates) => readPausePreview(clientId, pause, dates),
    onSuccess: (preview, dates) => setReview({ dates, preview }),
    onError: (error) => {
      const refusal = pauseRefusal(error, changing);
      setFailure(refusal?.text ?? "No pudimos cargar sus clases.");
      if (refusal !== null) onRefused(error);
    },
  });
  const save = useMutation({
    mutationFn: async (dates: PauseDates) => {
      const note = draft.note.trim();
      if (pause !== undefined) {
        await sendChange(pause, { ...dates, note: note === "" ? null : note });
        return;
      }
      const body = { ...dates, ...(note === "" ? {} : { note }) };
      await sendGrant(clientId, body, keyFor(body));
    },
    onSuccess: () => {
      onSaved(review?.preview.notifiesClient === true);
      // Her plan, bookings, lists and the counts all moved.
      void queryClient.invalidateQueries();
    },
    onError: (error) => {
      const refusal = pauseRefusal(error, changing);
      setFailure(refusal?.text ?? "No pudimos guardar la pausa.");
      if (refusal === null) return;
      // Other dates may do: back to them, with what was written.
      if (refusal.aboutDates) setReview(null);
      onRefused(error);
    },
  });

  const error = failure === null ? null : <InlineError>{failure}</InlineError>;
  if (review !== null) {
    const { startsOn, endsOn } = review.dates;
    return (
      <ConfirmDialog
        key="review"
        open
        onOpenChange={onClose}
        title={changing ? "Revisa los cambios" : "Revisa la pausa"}
        confirmLabel={changing ? "Guardar cambios" : "Dar la pausa"}
        tone="primary"
        busy={save.isPending}
        onConfirm={() => {
          setFailure(null);
          save.mutate(review.dates);
        }}
      >
        <p>
          <Facts>
            {`Del ${formatDayRange(startsOn, endsOn)} · ${formatDayCount(startsOn, endsOn)}. ${canBookFromLine(endsOn, studioRules) ?? ""}`.trim()}
          </Facts>
        </p>
        <h3 className="pt-1.5 tipo-titulo-seccion">Qué va a pasar</h3>
        <SummaryRows boxed>
          <PauseEffectRows
            effects={healthPauseEffects(
              review.preview,
              firstNameOf(clientName),
              today,
            )}
          />
        </SummaryRows>
        {error}
      </ConfirmDialog>
    );
  }
  return (
    <ConfirmDialog
      key="dates"
      open
      onOpenChange={onClose}
      title={changing ? "Cambiar pausa" : "Pausa por salud"}
      confirmLabel="Continuar"
      tone="primary"
      pending={!check.ready}
      busy={look.isPending}
      onConfirm={() => {
        const { startsOn, endsOn } = check;
        if (startsOn === null || endsOn === null) return;
        setFailure(null);
        look.mutate({ startsOn, endsOn });
      }}
    >
      <PauseDatesFields
        draft={draft}
        check={check}
        rules={rules}
        pause={pause}
        today={today}
        onChange={(change) => {
          setFailure(null);
          setDraft((current) => ({ ...current, ...change }));
        }}
      />
      {error}
    </ConfirmDialog>
  );
}

/**
 * 347: the Administrator or the Coordinator pauses a Plan for her health, or
 * changes a pause already given. The reason and the note stay with them.
 */
export function HealthPauseDialog(props: DialogProps) {
  const { clientId, clientName, pause } = props;
  const queryClient = useQueryClient();
  const [failure, setFailure] = useState<string | null>(null);
  // What she has now may no longer offer this dialog, so a refusal is read
  // here first and the file is brought up to date on closing.
  const outdated = useRef(false);
  const onRefused = (error: unknown) => {
    if (wasChanged(error)) void queryClient.invalidateQueries();
    else outdated.current = true;
  };
  const onClose = () => {
    props.onClose();
    if (outdated.current) void queryClient.invalidateQueries();
  };
  const role = useAdminRole();
  const query = useQuery(healthPausesQueryOptions(clientId));
  const title = pause === undefined ? "Pausa por salud" : "Cambiar pausa";
  const rules = query.data;

  // A later read that fails keeps the last answer, and what is written.
  if (rules !== undefined && (pause !== undefined || rules.blocker === null)) {
    // Another version starts again: its dates and its version go together.
    return (
      <PauseSteps
        key={pause?.version}
        {...props}
        rules={rulesFor(rules, pause)}
        failure={failure}
        onFailure={setFailure}
        onRefused={onRefused}
        onClose={onClose}
      />
    );
  }
  return (
    <ConfirmDialog
      open
      onOpenChange={onClose}
      title={title}
      confirmLabel="Reintentar"
      tone="primary"
      busy={query.isFetching}
      blockedAction={
        query.isPending ? null : rules === undefined ? undefined : role ===
            "administrator" &&
          rules.blocker === "health_pause_payment_observed" ? (
          <Button variant="secondary" asChild>
            <Link to="/dinero/pagos" search={{ status: "all", q: clientName }}>
              Ver el pago
            </Link>
          </Button>
        ) : null
      }
      onConfirm={() => void query.refetch()}
    >
      {rules !== undefined && rules.blocker !== null ? (
        <NeutralNotice icon="info">
          {blockedLine(rules.blocker, role)}
        </NeutralNotice>
      ) : query.isPending ? (
        <PauseLoading />
      ) : (
        <InlineError>No pudimos cargar sus clases.</InlineError>
      )}
    </ConfirmDialog>
  );
}

import { useQuery } from "@tanstack/react-query";
import { studioRulesQueryOptions } from "../../../studio-rules/studio-rules-queries";
import {
  formatListDate,
  type ClientHealthPausesDto,
  type HealthPauseDto,
} from "@pilates/api-contracts";
import { useId, type ReactNode } from "react";
import { CircleAlert } from "../../../components/ui/icons";
import { CivilDateInput } from "../../../components/form/civil-date-input";
import {
  SummaryRow,
  SummaryRows,
} from "../../../components/panel/summary-rows";
import { Label } from "../../../components/ui/label";
import { Textarea } from "../../../components/ui/textarea";
import {
  canBookFromLine,
  firstDayLimit,
  lastDayLimit,
  noteMaxLength,
  noteReaders,
} from "./health-pause-copy";
import type { PauseDraft, PauseDraftCheck } from "./pause-draft";

function DateField({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error: string | null;
  hint: string | null;
  children: (props: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}) {
  const id = useId();
  const line = error ?? hint;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        "aria-invalid": error !== null,
        "aria-describedby": line === null ? undefined : `${id}-line`,
      })}
      {line === null ? null : error === null ? (
        <p id={`${id}-line`} className="tipo-secundario text-texto">
          {line}
        </p>
      ) : (
        <p
          id={`${id}-line`}
          role="alert"
          className="flex items-start gap-1.5 tipo-secundario text-peligro"
        >
          <CircleAlert
            size={16}
            aria-hidden="true"
            className="mt-px shrink-0"
          />
          {line}
        </p>
      )}
    </div>
  );
}

/** 347 (RW-pausa-salud-fechas): both days of the pause and the private note. */
export function PauseDatesFields({
  draft,
  check,
  rules,
  pause,
  today,
  onChange,
}: {
  draft: PauseDraft;
  check: PauseDraftCheck;
  rules: ClientHealthPausesDto;
  pause: HealthPauseDto | undefined;
  today: string;
  onChange: (change: Partial<PauseDraft>) => void;
}) {
  const noteId = useId();
  const { startsOn, endsOn } = check;
  const studioRules = useQuery(studioRulesQueryOptions()).data;
  return (
    <div className="flex flex-col gap-3">
      {pause !== undefined && !pause.canChangeFirstDay ? (
        <div className="flex flex-col gap-1.5">
          <SummaryRows boxed>
            <SummaryRow label="Primer día en pausa">
              {formatListDate(pause.startsOn)}
            </SummaryRow>
          </SummaryRows>
          <p className="tipo-secundario text-texto">
            Lo cambia la administradora.
          </p>
        </div>
      ) : (
        <DateField
          label="Primer día en pausa"
          error={check.startsOnProblem}
          hint={
            rules.lastAttendedOn === null
              ? null
              : `Vino por última vez el ${formatListDate(rules.lastAttendedOn)}.`
          }
        >
          {(field) => (
            <CivilDateInput
              {...field}
              {...firstDayLimit(rules)}
              value={draft.startsOn}
              rangeEnd={endsOn ?? undefined}
              onChange={(value) => onChange({ startsOn: value })}
            />
          )}
        </DateField>
      )}
      <DateField
        label="Último día en pausa"
        error={check.endsOnProblem}
        hint={endsOn === null ? null : canBookFromLine(endsOn, studioRules)}
      >
        {(field) => (
          <CivilDateInput
            {...field}
            {...lastDayLimit(startsOn, today)}
            value={draft.endsOn}
            rangeStart={startsOn ?? undefined}
            onChange={(value) => onChange({ endsOn: value })}
          />
        )}
      </DateField>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={noteId}>Nota (opcional)</Label>
        <Textarea
          id={noteId}
          rows={3}
          maxLength={noteMaxLength}
          value={draft.note}
          aria-describedby={`${noteId}-hint`}
          onChange={(event) => onChange({ note: event.target.value })}
        />
        <p id={`${noteId}-hint`} className="tipo-secundario text-texto">
          {noteReaders}
        </p>
      </div>
    </div>
  );
}

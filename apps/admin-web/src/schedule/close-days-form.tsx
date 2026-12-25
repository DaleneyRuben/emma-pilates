import type {
  CloseStudioDto,
  StudioClosureDatesDto,
  StudioClosurePreviewDto,
} from "@pilates/api-contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { parseCivilDate } from "../components/form/civil-date";
import { CivilDateInput } from "../components/form/civil-date-input";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../components/form/form";
import { FormErrorSummary } from "../components/form/form-error-summary";
import { SidePanelBody, SidePanelFooter } from "../components/panel/side-panel";
import { PanelBlock } from "../components/panel/summary-rows";
import { Button } from "../components/ui/button";
import { IconDisc } from "../components/ui/icon-disc";
import { InlineError } from "../components/ui/inline-error";
import { Input } from "../components/ui/input";
import { Select } from "../components/ui/select";
import { addDays, boliviaToday } from "../lib/bolivia-time";
import {
  closedDays,
  closingDays,
  closureReasons,
  effectLines,
  startsAddingDays,
  type ClosureReason,
} from "./close-days-words";

export type ClosurePreview =
  | { status: "none" }
  | { status: "loading" }
  | { status: "failed"; onRetry: () => void }
  | { status: "refused"; reason: string }
  | { status: "ready"; effect: StudioClosurePreviewDto };

const reasonLetters = 40;
// Classes are created 30 days ahead (ADR-0059), so no closure is kept.
const daysAhead = 30;

const schema = (today: string) =>
  z
    .object({
      from: z.string(),
      to: z.string(),
      reason: z.enum(["", "blockades", "holiday", "repairs", "other"]),
      customReason: z.string(),
      // Empty until someone chooses: the reason decides before.
      planDays: z.enum(["", "add", "none"]),
    })
    .superRefine((values, context) => {
      const issue = (path: string, message: string) =>
        context.addIssue({ code: "custom", path: [path], message });
      const last = addDays(today, daysAhead);
      for (const name of ["from", "to"] as const) {
        const date = parseCivilDate(values[name]);
        if (date === null) issue(name, "Elige la fecha.");
        else if (date < today) issue(name, "Elige una fecha desde hoy.");
        else if (date > last)
          issue(name, "Elige una fecha de los próximos 30 días.");
        else if (name === "to" && date < values.from)
          issue(name, "Elige el mismo día o uno posterior.");
      }
      if (values.reason === "") issue("reason", "Elige el motivo.");
      if (values.reason !== "other") return;
      const letters = values.customReason.trim().length;
      if (letters === 0) issue("customReason", "Escribe el motivo.");
      else if (letters > reasonLetters)
        issue("customReason", `Usa hasta ${reasonLetters} letras.`);
    });
type Values = z.infer<ReturnType<typeof schema>>;

/** The days, once they can be closed. */
const datesOf = (
  { from, to }: Pick<Values, "from" | "to">,
  today: string,
): StudioClosureDatesDto | null =>
  closedDays(from, to) === null ||
  from < today ||
  to > addDays(today, daysAhead)
    ? null
    : { startsOn: from, endsOn: to };

function WhatWillHappen({
  preview,
  adds,
}: {
  preview: ClosurePreview;
  adds: boolean;
}) {
  if (preview.status === "none") return null;
  if (preview.status === "loading") {
    return (
      <p role="status" className="tipo-secundario text-texto">
        Contando las clases…
      </p>
    );
  }
  if (preview.status === "refused") {
    return <InlineError className="w-full">{preview.reason}</InlineError>;
  }
  if (preview.status === "failed") {
    return (
      <div className="flex flex-col items-start gap-2">
        <InlineError className="w-full">
          No pudimos contar las clases de esos días.
        </InlineError>
        <Button type="button" variant="neutral" onClick={preview.onRetry}>
          Reintentar
        </Button>
      </div>
    );
  }
  const lines = effectLines(preview.effect, adds);
  if (lines.length === 0) {
    return (
      <p className="tipo-secundario text-texto">No hay clases en esos días.</p>
    );
  }
  return (
    <>
      <PanelBlock title="Qué va a pasar">
        <ul className="flex flex-col lineas-suaves [--linea-desde:50px] md:rounded-tarjeta md:border md:border-borde md:bg-superficie md:px-4">
          {lines.map(({ icon: Glyph, title, note }) => (
            <li key={title} className="flex items-center gap-2.5 py-2.5">
              <IconDisc>
                <Glyph size={20} aria-hidden="true" />
              </IconDisc>
              <span className="flex min-w-0 flex-col gap-px">
                <span className="tipo-titulo-fila">{title}</span>
                <span className="tipo-secundario">{note}</span>
              </span>
            </li>
          ))}
        </ul>
      </PanelBlock>
      <p className="tipo-secundario text-texto">No se puede deshacer.</p>
    </>
  );
}

// «Cerrar días» (owner, 2026-12-23): the days, why, and what that does, on
// one screen. It cannot be undone, so nothing is sent before it is said.
export function CloseDaysForm({
  preview,
  busy,
  locked,
  failure,
  onEdit,
  onDatesChange,
  onSubmit,
}: {
  preview: ClosurePreview;
  busy: boolean;
  /** Sent, without knowing yet whether it closed: only that can be sent. */
  locked: boolean;
  failure: string | null;
  onEdit: () => void;
  /** The days to count, or null while they cannot be closed. */
  onDatesChange: (dates: StudioClosureDatesDto | null) => void;
  onSubmit: (closure: CloseStudioDto) => void;
}) {
  const today = boliviaToday();
  const form = useForm<Values>({
    resolver: zodResolver(schema(today)),
    defaultValues: {
      from: "",
      to: "",
      reason: "",
      customReason: "",
      planDays: "",
    },
  });
  const values = useWatch({ control: form.control }) as Values;
  const { from, to, reason } = values;
  const dates = datesOf(values, today);
  const days = dates === null ? null : closedDays(from, to);
  const startsOn = dates?.startsOn;
  const endsOn = dates?.endsOn;
  useEffect(() => {
    onDatesChange(
      startsOn === undefined || endsOn === undefined
        ? null
        : { startsOn, endsOn },
    );
  }, [startsOn, endsOn, onDatesChange]);
  // An error can depend on another field: check again when that one changes.
  const { trigger, clearErrors, formState } = form;
  const { isSubmitted } = formState;
  useEffect(() => {
    if (isSubmitted) void trigger(["from", "to"]);
  }, [from, to, isSubmitted, trigger]);
  useEffect(() => clearErrors("customReason"), [reason, clearErrors]);

  const effect =
    days !== null && preview.status === "ready" ? preview.effect : null;
  const gained = effect?.daysToAdd ?? days;
  const adds =
    gained !== 0 &&
    (values.planDays === ""
      ? startsAddingDays(reason, effect)
      : values.planDays === "add");
  const written = values.customReason.trim();
  const ready =
    days === null || (effect !== null && effectLines(effect, adds).length > 0);

  const submit = form.handleSubmit((chosen) => {
    if (dates === null || effect === null) return;
    onSubmit({
      ...dates,
      reason: chosen.reason as ClosureReason,
      customReason: chosen.reason === "other" ? written : null,
      addsDays: adds,
    });
  });
  const limits = { min: today, max: addDays(today, daysAhead) };

  return (
    <Form {...form}>
      <form
        onSubmit={submit}
        onChange={onEdit}
        noValidate
        className="flex flex-1 flex-col"
      >
        <SidePanelBody>
          <FormErrorSummary />
          <fieldset disabled={locked} className="contents">
            <div className="grid grid-cols-2 gap-2.5">
              <FormField
                control={form.control}
                name="from"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Desde</FormLabel>
                    <FormControl>
                      <CivilDateInput
                        {...field}
                        {...limits}
                        disabled={locked}
                        onChange={(next) => {
                          field.onChange(next);
                          // One day is the shortest closure.
                          if (parseCivilDate(next) !== null && to === "") {
                            form.setValue("to", next);
                          }
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="to"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hasta</FormLabel>
                    <FormControl>
                      <CivilDateInput
                        {...field}
                        {...limits}
                        disabled={locked}
                        rangeStart={from}
                        align="end"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Motivo</FormLabel>
                  <FormControl>
                    <Select {...field}>
                      <option value="">Elige el motivo</option>
                      {closureReasons.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </FormControl>
                  {reason === "other" ? null : (
                    <FormDescription>
                      Las clientas lo leen en su aviso.
                    </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
            {reason === "other" ? (
              <FormField
                control={form.control}
                name="customReason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Escribe el motivo</FormLabel>
                    <FormControl>
                      <Input {...field} autoComplete="off" />
                    </FormControl>
                    <FormDescription>
                      {written === ""
                        ? "Las clientas lo leen en su aviso."
                        : `Las clientas leerán «Por ${written}».`}{" "}
                      Hasta {reasonLetters} letras.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : null}
            <FormField
              control={form.control}
              name="planDays"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Días para los planes</FormLabel>
                  <FormControl>
                    <Select {...field} value={adds ? "add" : "none"}>
                      {gained === 0 ? null : (
                        <option value="add">
                          {gained === null
                            ? "Sumar los días"
                            : `Sumar ${closingDays(gained)}`}
                        </option>
                      )}
                      <option value="none">No sumar</option>
                    </Select>
                  </FormControl>
                  <FormDescription>
                    {gained === 0
                      ? `Los planes ya ganaron ${days === 1 ? "este día" : "estos días"}.`
                      : adds
                        ? "Así nadie pierde días que ya pagó."
                        : `Los planes no ganan ${days === 1 ? "este día" : "estos días"}.`}
                  </FormDescription>
                </FormItem>
              )}
            />
          </fieldset>
          {days === null ? null : (
            <WhatWillHappen preview={preview} adds={adds} />
          )}
          {failure === null ? null : <InlineError>{failure}</InlineError>}
        </SidePanelBody>
        <SidePanelFooter>
          <Button type="submit" size="lg" busy={busy} disabled={!ready}>
            {days === null ? "Cerrar días" : `Cerrar ${closingDays(days)}`}
          </Button>
        </SidePanelFooter>
      </form>
    </Form>
  );
}

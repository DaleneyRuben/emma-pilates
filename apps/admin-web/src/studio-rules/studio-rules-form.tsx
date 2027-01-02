import { zodResolver } from "@hookform/resolvers/zod";
import type { StudioSettingsDto } from "@pilates/api-contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm, useWatch, type Control } from "react-hook-form";
import { z } from "zod";
import { isApiError } from "../api/problem";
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
import { CivilDateInput } from "../components/form/civil-date-input";
import { civilDateValue, parseCivilDate } from "../components/form/civil-date";
import { wholeNumberField } from "../components/form/number-field";
import { Button } from "../components/ui/button";
import { InlineError } from "../components/ui/inline-error";
import { Input } from "../components/ui/input";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { OpeningDateQuestion } from "./opening-date-question";
import { isUnusualOpening, movesUnknown } from "./opening-date-words";
import {
  formatCancellationWindow,
  freeClassesLabel,
  openingDayLabel,
} from "./studio-rules-format";
import {
  openingMovesQueryOptions,
  useStudioSettingsChange,
} from "./studio-rules-queries";

const percent = () => wholeNumberField(0, 100, "Un porcentaje entre 0 y 100.");

const settingsSchema = z.object({
  minimumBookings: wholeNumberField(1, 20, "Entre 1 y 20 reservas."),
  bookingWindowDays: wholeNumberField(1, 30, "Entre 1 y 30 días."),
  invitesPerHostPerMonth: wholeNumberField(1, 10, "Entre 1 y 10 clases."),
  // At 100 % nothing would be left to cover the costs with (6-08).
  taxRatePercent: percent().refine(
    (rate) => rate < 100,
    "El impuesto tiene que ser menor que 100.",
  ),
  renewalTargetMonths1To6Percent: percent(),
  renewalTargetMonths7To12Percent: percent(),
  renewalTargetFromMonth13Percent: percent(),
  // dd/mm/aaaa whatever the browser's language (walkthrough 2026-11-04 n.º 4).
  openingDate: civilDateValue.transform((date) => (date === "" ? null : date)),
});

type SettingsInput = z.input<typeof settingsSchema>;
type SettingsOutput = z.output<typeof settingsSchema>;

const failureMessage = (error: unknown): string => {
  if (!isApiError(error)) return "No pudimos guardar. Inténtalo de nuevo.";
  switch (error.code) {
    case "invalid_request":
    case "invalid_studio_setting":
      return "Revisa los datos: hay un valor que no es válido.";
    case "administration_access_denied":
      return "No tienes permiso para cambiar las reglas del estudio.";
    default:
      return "No pudimos guardar. Inténtalo de nuevo.";
  }
};

const valuesOf = (settings: StudioSettingsDto): SettingsInput => ({
  minimumBookings: String(settings.minimumBookings),
  bookingWindowDays: String(settings.bookingWindowDays),
  invitesPerHostPerMonth: String(settings.invitesPerHostPerMonth),
  taxRatePercent: String(settings.taxRatePercent),
  renewalTargetMonths1To6Percent: String(
    settings.renewalTargetMonths1To6Percent,
  ),
  renewalTargetMonths7To12Percent: String(
    settings.renewalTargetMonths7To12Percent,
  ),
  renewalTargetFromMonth13Percent: String(
    settings.renewalTargetFromMonth13Percent,
  ),
  openingDate: settings.openingDate ?? "",
});

type Field = {
  name: keyof SettingsInput;
  label: string;
  helper?: string;
};

// Owner, 2026-12-23: the Plans already sold that go along with a later
// opening, said before saving it. Nothing when none does.
function OpeningMoves({
  control,
  stored,
}: {
  control: Control<SettingsInput, unknown, SettingsOutput>;
  stored: string | null;
}) {
  const date = parseCivilDate(useWatch({ control, name: "openingDate" }));
  const moves = useQuery({
    ...openingMovesQueryOptions(date ?? ""),
    enabled: date !== null && date !== stored,
  });
  const plans = moves.data?.plans ?? 0;
  if (date === null || date === stored) return null;
  if (moves.isError) {
    return <NeutralNotice icon="info">{movesUnknown}</NeutralNotice>;
  }
  if (plans === 0) return null;
  return (
    <NeutralNotice icon="info">
      {`${plans === 1 ? "1 plan pasará" : `${plans} planes pasarán`} al ${openingDayLabel(date)}.`}
    </NeutralNotice>
  );
}

// AW36: the values the owner's decisions call configurable (BKM-004). The
// page keys the form by version, so a saved or newer version resets it and
// the page, not the form, keeps the line saying what happened.
export function StudioRulesForm({
  settings,
  onSaved,
  onConflict,
}: {
  settings: StudioSettingsDto;
  onSaved: () => void;
  onConflict: () => void;
}) {
  const change = useStudioSettingsChange();
  const queryClient = useQueryClient();
  const [failure, setFailure] = useState<string | null>(null);
  // What waits for her answer about an unusual Opening Date.
  const [asked, setAsked] = useState<{
    values: SettingsOutput;
    date: string;
    plans: number | null;
  } | null>(null);
  const form = useForm<SettingsInput, unknown, SettingsOutput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: valuesOf(settings),
  });

  const save = async (values: SettingsOutput) => {
    try {
      await change.mutateAsync({
        expectedVersion: settings.version,
        ...values,
      });
      onSaved();
    } catch (error) {
      if (
        isApiError(error) &&
        error.code === "studio_settings_version_conflict"
      ) {
        onConflict();
        return;
      }
      setFailure(failureMessage(error));
    }
  };

  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    const date = values.openingDate;
    if (
      date === null ||
      date === settings.openingDate ||
      !isUnusualOpening(date)
    ) {
      await save(values);
      return;
    }
    const plans = await queryClient
      .fetchQuery(openingMovesQueryOptions(date))
      .then(
        (moves) => moves.plans,
        () => null,
      );
    setAsked({ values, date, plans });
  });
  const working = form.formState.isSubmitting || change.isPending;

  const renderField = ({ name, label, helper }: Field) => (
    <FormField
      key={name}
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            {name === "openingDate" ? (
              <CivilDateInput {...field} />
            ) : (
              <Input inputMode="numeric" {...field} />
            )}
          </FormControl>
          <FormDescription>{helper}</FormDescription>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  const check = formatCancellationWindow(
    settings.minimumBookingsCheckLeadMinutes,
  );

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3.5">
        <FormErrorSummary />
        <div className="contents">
          {renderField({
            name: "minimumBookings",
            label: "Mínimo de reservas por clase",
            helper: `Una clase con menos reservas se cancela sola ${check} antes de empezar.`,
          })}
          {renderField({
            name: "bookingWindowDays",
            label: "Días adelante que una clienta puede reservar",
            helper:
              "Contando hoy. Las apps solo dejan reservar dentro de esos días.",
          })}
          {renderField({
            name: "invitesPerHostPerMonth",
            label: freeClassesLabel,
            helper: "Una por amiga.",
          })}
        </div>
        <div>
          {renderField({
            name: "taxRatePercent",
            label: "Impuestos sobre las ventas (%)",
            helper: "La parte de cada venta que se separa para impuestos.",
          })}
        </div>
        <fieldset className="flex flex-col gap-3">
          <legend className="pb-2 tipo-titulo-seccion text-texto">
            Meta de renovación de la coordinadora
          </legend>
          <div className="grid gap-3 md:grid-cols-3">
            {renderField({
              name: "renewalTargetMonths1To6Percent",
              label: "Meses 1 a 6 (%)",
            })}
            {renderField({
              name: "renewalTargetMonths7To12Percent",
              label: "Meses 7 a 12 (%)",
            })}
            {renderField({
              name: "renewalTargetFromMonth13Percent",
              label: "Desde el mes 13 (%)",
            })}
          </div>
          <p className="tipo-secundario text-texto">
            Los meses se cuentan desde la fecha de apertura.
          </p>
        </fieldset>
        <div className="flex flex-col gap-2.5">
          {renderField({
            name: "openingDate",
            label: "Fecha de apertura",
            helper:
              "Déjala vacía hasta conocerla. Antes de esa fecha, las clientas pueden comprar con inicio el día de la apertura.",
          })}
          <OpeningMoves control={form.control} stored={settings.openingDate} />
        </div>
        {failure === null ? null : <InlineError>{failure}</InlineError>}
        <Button
          type="submit"
          size="lg"
          className="self-start max-[699.98px]:self-stretch"
          busy={working}
          disabled={working}
        >
          Guardar cambios
        </Button>
      </form>
      {asked === null ? null : (
        <OpeningDateQuestion
          date={asked.date}
          plans={asked.plans}
          busy={change.isPending}
          onDismiss={() => setAsked(null)}
          onConfirm={() => void save(asked.values).then(() => setAsked(null))}
        />
      )}
    </Form>
  );
}

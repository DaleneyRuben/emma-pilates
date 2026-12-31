import { zodResolver } from "@hookform/resolvers/zod";
import type { AdminPlanDto, PlanInputDto } from "@pilates/api-contracts";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { isApiError } from "../../api/problem";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/form/form";
import { FormErrorSummary } from "../../components/form/form-error-summary";
import {
  bolivianosField,
  bolivianosText,
} from "../../components/form/money-field";
import { wholeNumberField } from "../../components/form/number-field";
import {
  SidePanelBody,
  SidePanelFooter,
} from "../../components/panel/side-panel";
import { SecondAction } from "../../components/panel/second-action";
import { Button } from "../../components/ui/button";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { InlineError } from "../../components/ui/inline-error";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { Input } from "../../components/ui/input";
import { Select } from "../../components/ui/select";
import { PlanBadgeField } from "./plan-badge-field";
import {
  durationLabel,
  isSingleClass,
  planBadgeMaxLength,
  planDurations,
  recommendationOption,
  weeklyRecommendations,
} from "./plan-format";
import { usePlanChange } from "./plan-queries";

const priceMessage = "Escribe un monto como 1.050,00.";

const planSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Escribe el nombre.")
    .max(80, "Escribe hasta 80 caracteres."),
  durationDays: z
    .enum(["30", "60", "90"])
    .transform((days) => Number(days) as PlanInputDto["durationDays"]),
  badge: z
    .string()
    .trim()
    .max(planBadgeMaxLength, "Hasta 20 caracteres.")
    .transform((badge) => (badge === "" ? null : badge)),
  recommendedWeeklyClasses: z
    .enum(["", "1", "2", "3", "4", "5", "6", "7"])
    .transform((classes) => (classes === "" ? null : Number(classes))),
  classAllowance: wholeNumberField(1, 1000, "Entre 1 y 1.000 clases."),
  priceCentavos: bolivianosField({
    invalid: priceMessage,
    zero: "El precio debe ser mayor a cero.",
  }),
  displayOrder: wholeNumberField(0, 1000, "Un número desde 0."),
});

type PlanInput = z.input<typeof planSchema>;
type PlanOutput = z.output<typeof planSchema>;

const resolvePlan = zodResolver(planSchema);

// The single class has no tag to write, so one saved before is cleared
// instead of failing a field that is not there.
const planResolver: typeof resolvePlan = (values, context, options) =>
  resolvePlan(
    isSingleClass(values.classAllowance) ? { ...values, badge: "" } : values,
    context,
    options,
  );

const failureMessage = (error: unknown): string => {
  if (!isApiError(error)) return "No pudimos guardar. Inténtalo de nuevo.";
  switch (error.code) {
    case "plan_not_found":
      return "Este plan ya no existe. Cierra el panel y vuelve a abrir la lista.";
    case "invalid_request":
    case "invalid_catalog_value":
      return "Revisa los datos: hay un valor que no es válido.";
    case "administration_access_denied":
      return "No tienes permiso para cambiar los planes.";
    default:
      return "No pudimos guardar. Inténtalo de nuevo.";
  }
};

const textFields = [
  ["name", "Nombre", "Paquete de 8 clases", undefined],
  ["classAllowance", "Clases incluidas", "8", "numeric"],
  ["priceCentavos", "Precio", "560,00", "decimal"],
  ["displayOrder", "Orden en la app", "1", "numeric"],
] as const;

const helpers: Partial<Record<keyof PlanInput, string>> = {
  priceCentavos: "En bolivianos.",
  displayOrder: "Los planes se muestran a las clientas de menor a mayor.",
};

// AW05 with RW-ajustes-plan-editar-recomendacion (follow-up 333): name, an
// optional tag, a 30/60/90-day validity, a fixed class count, an optional
// recommendation of classes a week that never limits bookings, and the price.
// Prices are audited and never touch Subscriptions or open purchases
// (ADM-001 A3); hiding a Plan only removes it from the Client catalog.
export function PlanPanelForm({
  plan,
  onDone,
}: {
  plan: AdminPlanDto | undefined;
  onDone: () => void;
}) {
  const change = usePlanChange();
  const [failure, setFailure] = useState<string | null>(null);
  const [hiding, setHiding] = useState(false);
  const setVisibility = (planId: string, visible: boolean) =>
    change.mutateAsync({ kind: "visibility", planId, visible });
  const form = useForm<PlanInput, unknown, PlanOutput>({
    resolver: planResolver,
    defaultValues: {
      name: plan?.name ?? "",
      durationDays: String(
        plan?.durationDays ?? 30,
      ) as PlanInput["durationDays"],
      badge: plan?.badge ?? "",
      recommendedWeeklyClasses: String(
        plan?.recommendedWeeklyClasses ?? "",
      ) as PlanInput["recommendedWeeklyClasses"],
      classAllowance: plan === undefined ? "" : String(plan.classAllowance),
      priceCentavos:
        plan === undefined ? "" : bolivianosText(plan.priceCentavos),
      displayOrder: plan === undefined ? "" : String(plan.displayOrder),
    },
  });

  // V09-17: the visibility is saved apart from the form, so showing the Plan
  // with changes typed would publish the old price.
  const unsaved = form.formState.isDirty;
  const [showRefused, setShowRefused] = useState(false);
  if (showRefused && !unsaved) setShowRefused(false);
  // Hidden here with changes typed: the form stays, and a list of visible
  // Plans no longer brings its row.
  const [hiddenHere, setHiddenHere] = useState(false);
  const hidden = hiddenHere || (plan !== undefined && plan.hiddenAt !== null);

  const run = async (work: () => Promise<unknown>, after = onDone) => {
    setFailure(null);
    try {
      await work();
      after();
    } catch (error) {
      if (isApiError(error) && error.code === "plan_name_taken") {
        form.setError(
          "name",
          { message: "Ese nombre ya existe." },
          { shouldFocus: true },
        );
      } else {
        setFailure(failureMessage(error));
      }
    }
  };

  const submit = form.handleSubmit((input) =>
    run(() =>
      change.mutateAsync(
        plan === undefined
          ? { kind: "create", input }
          : { kind: "update", planId: plan.id, input },
      ),
    ),
  );

  const [nameField, allowanceField, ...moneyFields] = textFields;
  const renderText = ([
    name,
    label,
    example,
    inputMode,
  ]: (typeof textFields)[number]) => (
    <FormField
      key={name}
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input
              inputMode={inputMode}
              placeholder={`Ej.: ${example}`}
              {...field}
            />
          </FormControl>
          <FormDescription>{helpers[name]}</FormDescription>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  // «Pase de invitada»: the system's own Plan, at Bs 0 (R12, W5).
  const fixed = plan?.priceCentavos === 0;

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <SidePanelBody>
          {fixed ? (
            <NeutralNotice icon="info" still>
              Este plan no se edita.
            </NeutralNotice>
          ) : null}
          {/* Read only, yet as easy to read as any other Plan. */}
          <fieldset
            disabled={fixed}
            className="contents [&_:disabled]:opacity-100!"
          >
            <FormErrorSummary />
            {renderText(nameField)}
            <PlanBadgeField planId={plan?.id} />
            <div className="flex flex-col gap-1.5">
              <div className="grid grid-cols-2 items-start gap-2.5">
                <FormField
                  control={form.control}
                  name="durationDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Vigencia</FormLabel>
                      <FormControl>
                        <Select {...field}>
                          {planDurations.map((days) => (
                            <option key={days} value={String(days)}>
                              {durationLabel(days)}
                            </option>
                          ))}
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {renderText(allowanceField)}
              </div>
              <p className="tipo-secundario text-texto">
                Cantidad fija para todo el periodo.
              </p>
            </div>
            <FormField
              control={form.control}
              name="recommendedWeeklyClasses"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Clases recomendadas por semana (opcional)
                  </FormLabel>
                  <FormControl>
                    <Select {...field}>
                      <option value="">Sin recomendación</option>
                      {weeklyRecommendations.map((classes) => (
                        <option key={classes} value={String(classes)}>
                          {recommendationOption(classes)}
                        </option>
                      ))}
                    </Select>
                  </FormControl>
                  <FormDescription>
                    Solo es una sugerencia para la clienta; no limita sus
                    reservas.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            {moneyFields.map(renderText)}
          </fieldset>
          {plan === undefined || fixed ? null : (
            <NeutralNotice icon="info" still>
              Los planes vigentes y las compras ya iniciadas conservan su
              precio.
            </NeutralNotice>
          )}
          {showRefused ? (
            <InlineError>
              Tienes cambios sin guardar. Guárdalos antes de mostrar el plan.
            </InlineError>
          ) : null}
          {failure === null ? null : <InlineError>{failure}</InlineError>}
        </SidePanelBody>
        {fixed ? null : (
          <SidePanelFooter>
            <Button
              type="submit"
              size="lg"
              busy={change.isPending && change.variables?.kind !== "visibility"}
              disabled={change.isPending}
            >
              Guardar
            </Button>
            {plan === undefined ? null : (
              <SecondAction
                busy={
                  change.isPending &&
                  change.variables?.kind === "visibility" &&
                  !hiding
                }
                disabled={change.isPending}
                onClick={() => {
                  if (!hidden) setHiding(true);
                  else if (unsaved) setShowRefused(true);
                  else void run(() => setVisibility(plan.id, true));
                }}
              >
                {hidden ? "Mostrar en la app" : "Ocultar en la app"}
              </SecondAction>
            )}
          </SidePanelFooter>
        )}
      </form>
      {plan === undefined ? null : (
        // FIX-090: hiding takes the Plan out of the clients' catalogue, so
        // it asks first; showing it again does not.
        <ConfirmDialog
          open={hiding}
          onOpenChange={setHiding}
          title={`¿Ocultar ${plan.name} en la app?`}
          confirmLabel="Ocultar"
          tone="primary"
          busy={change.isPending}
          onConfirm={() =>
            void run(
              () => setVisibility(plan.id, false),
              unsaved ? () => setHiddenHere(true) : onDone,
            ).then(() => setHiding(false))
          }
        >
          <p>
            Las clientas dejan de verlo para comprarlo. Quien ya lo tiene lo
            conserva, y puedes mostrarlo de nuevo cuando quieras.
          </p>
        </ConfirmDialog>
      )}
    </Form>
  );
}

import { useQuery } from "@tanstack/react-query";
import { useFormContext, useWatch } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/form/form";
import { Input } from "../../components/ui/input";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { StatusPill } from "../../components/ui/status-pill";
import { durationName, isSingleClass, planBadgeMaxLength } from "./plan-format";
import { planListQueryOptions } from "./plan-queries";

type BadgeValues = {
  badge: string;
  durationDays: string;
  classAllowance: string;
};

// Every Plan at once, of which only the visible ones count: Clients never
// see a hidden Plan's tag (100 is the list's largest page; the catalogue is far
// smaller), to find a tag already set in the same duration.
const everyPlan = planListQueryOptions({
  visibility: "all",
  page: 1,
  pageSize: 100,
});

// RW-ajustes-plan-editar-recomendacion and RW-ajustes-plan-etiqueta-repetida
// (follow-up 333): an optional tag of up to 20 characters, shown as the app
// will show it, with a soft hint when its duration already has one. The
// hint never blocks the save.
export function PlanBadgeField({ planId }: { planId: string | undefined }) {
  const form = useFormContext<BadgeValues>();
  const [badge, durationDays, classAllowance] = useWatch({
    control: form.control,
    name: ["badge", "durationDays", "classAllowance"],
  });
  const plans = useQuery(everyPlan).data?.items ?? [];
  const tag = badge.trim();
  const other = plans.find(
    (plan) =>
      plan.id !== planId &&
      plan.hiddenAt === null &&
      plan.badge !== null &&
      !isSingleClass(plan.classAllowance) &&
      plan.durationDays === Number(durationDays),
  );

  if (isSingleClass(classAllowance)) return null;
  return (
    <FormField
      control={form.control}
      name="badge"
      render={({ field }) => (
        <FormItem>
          <div className="flex items-baseline justify-between gap-2">
            <FormLabel>Etiqueta (opcional)</FormLabel>
            <span
              aria-hidden="true"
              className="tabular tipo-secundario text-texto"
            >
              {`${tag.length}/${planBadgeMaxLength}`}
            </span>
          </div>
          <FormControl>
            <Input maxLength={planBadgeMaxLength} {...field} />
          </FormControl>
          <FormDescription className="flex flex-wrap items-center gap-2">
            Hasta 20 caracteres. En la app el plan se destaca con borde y esta
            etiqueta:
            {tag === "" ? null : (
              <span data-testid="plan-badge-preview">
                <StatusPill tone="accion">{tag}</StatusPill>
              </span>
            )}
          </FormDescription>
          {/* Always mounted, so a screen reader hears the hint appear. */}
          <div role="status" className="order-last empty:hidden">
            {tag === "" || other === undefined ? null : (
              <NeutralNotice
                icon="info"
                still
              >{`«${other.name}» también tiene etiqueta en ${durationName(other.durationDays)}. Te recomendamos una sola etiqueta por duración para que destaque. Puedes guardar igual.`}</NeutralNotice>
            )}
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

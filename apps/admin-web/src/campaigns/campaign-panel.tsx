import type { CampaignPreviewDto } from "@pilates/api-contracts";
import { useWatch } from "react-hook-form";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../components/form/form";
import { StepButtons } from "../components/form/step-buttons";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { cn } from "../lib/cn";
import { FormErrorSummary } from "../components/form/form-error-summary";
import {
  SidePanel,
  SidePanelBody,
  SidePanelFooter,
} from "../components/panel/side-panel";
import { Button } from "../components/ui/button";
import { FilterChips } from "../components/ui/filter-chips";
import { InlineError } from "../components/ui/inline-error";
import { Input } from "../components/ui/input";
import {
  campaignsGivenBefore,
  giveLabel,
  owedLine,
  pastCampaignLine,
  recipientLine,
  totalLine,
  type LostGrant,
} from "./campaign-copy";
import { classesEach, type CampaignForm } from "./campaign-form";

// Only the audience that exists today (FIX-064): every active Client, the
// ones without a current Plan collecting the classes with their next one.
const everyActiveClient = "active";

function Summary({
  preview,
  total,
}: {
  preview: CampaignPreviewDto;
  total: number | null;
}) {
  const owed = owedLine(preview.owed ?? []);
  return (
    <section
      aria-label="Resumen"
      className={cn(
        "flex flex-col gap-1.5 text-texto tipo-compacto",
        total !== null &&
          "rounded-tarjeta border border-borde bg-superficie p-3.5",
      )}
    >
      {total === null ? null : (
        <>
          <p aria-hidden="true" className="tipo-etiqueta">
            Resumen
          </p>
          <p className="tipo-titulo-seccion">{totalLine(total)}</p>
        </>
      )}
      <p>{`${recipientLine(preview.recipientCount)} No se puede deshacer.`}</p>
      {owed === null ? null : <p>{owed}</p>}
    </section>
  );
}

// FIX-091 (W13 A): the campaign's form in a side panel, with who receives it
// and how many classes it gives in total before «Regalar». The page keeps
// the confirmation and the grant.
export function CampaignPanel({
  open,
  onOpenChange,
  form,
  preview,
  lost,
  failure,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: CampaignForm;
  preview: CampaignPreviewDto;
  /** The last grant, when its answer never arrived. */
  lost: LostGrant | null;
  failure: string | null;
  onSubmit: () => void;
}) {
  const typedName = useWatch({ control: form.control, name: "name" });
  const typedClasses = useWatch({ control: form.control, name: "classes" });
  const each = classesEach(typedClasses);
  const total = each === null ? null : each * preview.recipientCount;
  // An older backend answers without `pastCampaigns`.
  const repeated = pastCampaignLine(
    typedName,
    campaignsGivenBefore(
      { name: typedName, classes: each },
      preview.pastCampaigns ?? [],
      lost,
    ),
  );

  return (
    <SidePanel open={open} onOpenChange={onOpenChange} title="Nueva campaña">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(() => onSubmit())}
          noValidate
          className="flex flex-1 flex-col"
        >
          <SidePanelBody>
            <FormErrorSummary />
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de la campaña</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej.: Navidad 2026" {...field} />
                  </FormControl>
                  <FormMessage />
                  {repeated === null ? null : (
                    <div className="mt-2">
                      <NeutralNotice icon="info">{repeated}</NeutralNotice>
                    </div>
                  )}
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="classes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Clases para cada clienta</FormLabel>
                  <StepButtons
                    value={
                      /^\d+$/.test(field.value) ? Number(field.value) : null
                    }
                    min={1}
                    max={4}
                    less="Una menos"
                    more="Una más"
                    onChange={(count) =>
                      form.setValue("classes", String(count), {
                        shouldValidate: form.formState.isSubmitted,
                      })
                    }
                  >
                    <FormControl>
                      <Input
                        inputMode="numeric"
                        className="w-16 border-borde-fuerte px-1 text-center tipo-titulo-seccion"
                        {...field}
                      />
                    </FormControl>
                  </StepButtons>
                  {form.formState.errors.classes === undefined ? (
                    <FormDescription>De 1 a 4 clases.</FormDescription>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex flex-col items-start gap-1.5">
              <p className="tipo-compacto-500 text-texto">Quiénes la reciben</p>
              <FilterChips
                label="Quiénes la reciben"
                value={everyActiveClient}
                options={[
                  {
                    value: everyActiveClient,
                    label: "Clientas activas",
                    count: preview.recipientCount,
                  },
                ]}
                onChange={() => undefined}
              />
            </div>
            <Summary preview={preview} total={total} />
          </SidePanelBody>
          <SidePanelFooter>
            {failure === null ? null : <InlineError>{failure}</InlineError>}
            {/* FIX-064 (finding 90): only when there is no active Client. */}
            <Button
              type="submit"
              disabled={
                preview.recipientCount === 0 ||
                form.formState.errors.classes !== undefined
              }
            >
              {giveLabel(total)}
            </Button>
          </SidePanelFooter>
        </form>
      </Form>
    </SidePanel>
  );
}

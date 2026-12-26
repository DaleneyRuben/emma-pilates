import { zodResolver } from "@hookform/resolvers/zod";
import {
  getGetAdminPromotionImageUrl,
  type AdminPromotionDto,
} from "@pilates/api-contracts";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useIdempotencyKey } from "../api/idempotency-key";
import { CivilDateInput } from "../components/form/civil-date-input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../components/form/form";
import { FormErrorSummary } from "../components/form/form-error-summary";
import { SidePanelBody } from "../components/panel/side-panel";
import { ConfirmDialog } from "../components/ui/confirm-dialog";
import { InlineError } from "../components/ui/inline-error";
import { Input } from "../components/ui/input";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { Textarea } from "../components/ui/textarea";
import { boliviaToday } from "../lib/bolivia-time";
import {
  imageChangeWarning,
  promotionSchemaFor,
  windowStatus,
  type PromotionSaveMode,
  type PromotionInput,
  type PromotionOutput,
} from "./promotion-form-schema";
import {
  PromotionImageField,
  type AttachedImage,
} from "./promotion-image-field";
import { imageUrlFor } from "./promotion-format";
import {
  PromotionPanelFooter,
  type FooterAction,
} from "./promotion-panel-footer";
import { imageRequired, promotionFailureMessage } from "./promotion-problems";
import { usePromotionChange } from "./promotion-queries";

const attachedImage = (
  promotion: AdminPromotionDto | undefined,
): AttachedImage | null =>
  promotion?.image === null || promotion?.image === undefined
    ? null
    : {
        imageAssetId: promotion.image.imageAssetId,
        width: promotion.image.width,
        height: promotion.image.height,
        // AW18's attached preview reads the 1440 px private variant.
        previewUrl: imageUrlFor(
          getGetAdminPromotionImageUrl(promotion.id, {
            variant: "promotion_1440",
          }),
          promotion.image.imageAssetId,
        ),
        label: "Imagen actual",
      };

type Outcome = "draft" | "changes" | "publish";

const notices: Record<Outcome, string> = {
  draft: "guardada como borrador.",
  changes: "guardada.",
  publish: "publicada.",
};

/**
 * AW18 with follow-ups 39 and 60: image first, then Título, Descripción,
 * and the display window. A draft stays private until «Publicar»; on a
 * published Promotion, replacing or removing the image warns that it
 * unpublishes on save and must be published again.
 */
export function PromotionPanelForm({
  promotion,
  onDone,
}: {
  promotion: AdminPromotionDto | undefined;
  onDone: (notice?: string) => void;
}) {
  const change = usePromotionChange();
  const keyFor = useIdempotencyKey();
  // Once created, a retry of «Publicar» publishes the saved row instead of
  // creating a second one.
  const [saved, setSaved] = useState(promotion);
  const [image, setImage] = useState(attachedImage(promotion));
  // 3-A8-01: saving waits for the image on its way up, so it never keeps the
  // old one in silence.
  const uploading = useRef<Promise<AttachedImage | null> | null>(null);
  const closed = useRef(false);
  useEffect(() => {
    closed.current = false;
    return () => {
      closed.current = true;
    };
  }, []);
  const [failure, setFailure] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [sending, setSending] = useState<FooterAction | null>(null);
  // A draft saves without dates; publishing or a published save needs both.
  const mode = useRef<PromotionSaveMode>("draft");
  const form = useForm<PromotionInput, unknown, PromotionOutput>({
    resolver: (values, context, options) =>
      zodResolver(promotionSchemaFor(mode.current))(values, context, options),
    defaultValues: {
      headline: promotion?.headline ?? "",
      description: promotion?.description ?? "",
      displayStartsOn: promotion?.displayStartsOn ?? "",
      displayEndsOn: promotion?.displayEndsOn ?? "",
    },
  });
  const typed = useWatch({ control: form.control });
  const imageChanged =
    (image?.imageAssetId ?? null) !== (saved?.image?.imageAssetId ?? null);
  const wasPublished = saved?.publishedAt != null;
  const published = wasPublished && !imageChanged;

  const range = windowStatus(
    boliviaToday(),
    typed.displayStartsOn ?? "",
    typed.displayEndsOn ?? "",
  );

  const run = async (work: () => Promise<string>) => {
    setFailure(null);
    try {
      onDone(await work());
    } catch (error) {
      setFailure(promotionFailureMessage(error));
    } finally {
      setDeleting(false);
      setSending(null);
    }
  };

  const persist = async (
    values: PromotionOutput,
    attached: AttachedImage | null,
  ): Promise<AdminPromotionDto> => {
    const input = { ...values, imageAssetId: attached?.imageAssetId ?? null };
    const row = (
      saved === undefined
        ? await change.mutateAsync({
            kind: "create",
            input,
            idempotencyKey: keyFor(input),
          })
        : await change.mutateAsync({
            kind: "update",
            promotionId: saved.id,
            input,
          })
    ) as AdminPromotionDto;
    setSaved(row);
    return row;
  };

  const save = (outcome: Outcome) => {
    if (outcome === "publish" && image === null && uploading.current === null) {
      setFailure(imageRequired);
      return undefined;
    }
    setFailure(null);
    mode.current = outcome === "draft" ? "draft" : "publish";
    return form.handleSubmit(async (values) => {
      setSending(outcome);
      let attached = image;
      if (uploading.current !== null) {
        attached = await uploading.current;
        if (closed.current) return;
        // Its field already says why the image was refused.
        if (attached === null) {
          setSending(null);
          return;
        }
        // A new image unpublishes it: the panel says so before she saves.
        if (
          outcome === "changes" &&
          attached.imageAssetId !== saved?.image?.imageAssetId
        ) {
          setSending(null);
          return;
        }
      }
      return run(async () => {
        const row = await persist(values, attached);
        if (outcome === "publish") {
          await change.mutateAsync({ kind: "publish", promotionId: row.id });
        }
        return `Promoción «${row.headline}» ${notices[outcome]}`;
      });
    })();
  };

  const unpublish = () => {
    setSending("unpublish");
    return run(async () => {
      if (saved === undefined) throw new Error("unsaved");
      await change.mutateAsync({ kind: "unpublish", promotionId: saved.id });
      return `Promoción «${saved.headline}» ya no se publica en la app.`;
    });
  };

  // Delete archives the row and releases its image (BKM-001, ADR-0076).
  const remove = () =>
    run(async () => {
      if (saved === undefined) throw new Error("unsaved");
      await change.mutateAsync({ kind: "delete", promotionId: saved.id });
      return `Promoción «${saved.headline}» eliminada.`;
    });

  return (
    <Form {...form}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save(published ? "changes" : "draft");
        }}
        noValidate
        className="flex flex-1 flex-col"
      >
        <SidePanelBody>
          <FormErrorSummary />
          <PromotionImageField
            value={image}
            onChange={setImage}
            onUpload={(next) => {
              uploading.current = next;
              void next.finally(() => {
                if (uploading.current === next) uploading.current = null;
              });
            }}
          />
          {wasPublished && imageChanged ? (
            <NeutralNotice icon="info">
              {imageChangeWarning(image !== null)}
            </NeutralNotice>
          ) : null}
          <FormField
            control={form.control}
            name="headline"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Título</FormLabel>
                <FormControl>
                  <Input maxLength={80} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Descripción</FormLabel>
                <FormControl>
                  <Textarea rows={3} maxLength={280} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2.5">
            <FormField
              control={form.control}
              name="displayStartsOn"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fecha de inicio</FormLabel>
                  <FormControl>
                    <CivilDateInput
                      {...field}
                      rangeEnd={typed.displayEndsOn ?? undefined}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="displayEndsOn"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fecha de fin</FormLabel>
                  <FormControl>
                    <CivilDateInput
                      {...field}
                      align="end"
                      rangeStart={typed.displayStartsOn ?? undefined}
                      min={typed.displayStartsOn ?? undefined}
                      minReason="La fecha de fin no puede ser anterior a la de inicio."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <p className="tipo-secundario text-texto">
            Entre esas dos fechas la promoción aparece en el inicio de la app;
            fuera del rango se guarda pero no se muestra.
          </p>
          {wasPublished ? (
            <NeutralNotice icon={range.showing ? "check" : "clock"} still>
              {range.text}
            </NeutralNotice>
          ) : null}
          {failure === null ? null : <InlineError>{failure}</InlineError>}
        </SidePanelBody>
        <PromotionPanelFooter
          published={published}
          pending={change.isPending || sending !== null}
          sending={sending}
          editing={saved !== undefined}
          onSaveDraft={() => void save("draft")}
          onPublish={() => void save("publish")}
          onSaveChanges={() => void save("changes")}
          onUnpublish={() => void unpublish()}
          onDelete={() => setDeleting(true)}
        />
      </form>
      {saved === undefined ? null : (
        <ConfirmDialog
          open={deleting}
          onOpenChange={setDeleting}
          title={`¿Eliminar la promoción «${saved.headline}»?`}
          confirmLabel="Eliminar"
          busy={change.isPending}
          onConfirm={() => void remove()}
        >
          <p>
            Se quita del carrusel y de esta lista, y su imagen se borra. Esta
            acción no se puede deshacer.
          </p>
        </ConfirmDialog>
      )}
    </Form>
  );
}

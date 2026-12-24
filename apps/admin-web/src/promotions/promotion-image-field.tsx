import { useId, useRef, useState, type DragEvent } from "react";
import { adminFetch } from "../api/fetcher";
import { useRequest } from "../api/use-request";
import {
  checkImage,
  readImageDimensions,
  UploadFailure,
  uploadFailureMessage,
  uploadImage,
} from "../api/upload-image";
import { Button } from "../components/ui/button";
import { Upload } from "../components/ui/icons";
import { InlineError } from "../components/ui/inline-error";
import { TextLink } from "../components/ui/text-link";
import { cn } from "../lib/cn";
import { PromotionImagePreview } from "./promotion-image-preview";

/** The image the form will save: the current one or a freshly uploaded one. */
export type AttachedImage = {
  imageAssetId: string;
  width: number;
  height: number;
  /** What the preview shows: an object URL of the chosen file, or the private route. */
  previewUrl: string;
  /** The file's name, or "Imagen actual" for the one already attached. */
  label: string;
};

type Status =
  | { kind: "idle" }
  | { kind: "uploading" }
  | { kind: "failed"; message: string };

const acceptedTypes = "image/jpeg,image/png,image/webp";

/**
 * AW18 with follow-up 60: the dashed drop target first, then the chosen
 * image previewed at 16:9 with the discarded edges dimmed, its name and
 * size, «Cambiar imagen» and «Quitar». A file is checked in the browser
 * (ADR-0072's format and size, UPL-002's 1200 × 675 minimum) before the
 * three upload calls, and the worker's refusal is reported in place.
 */
export function PromotionImageField({
  value,
  onChange,
  onUpload,
}: {
  value: AttachedImage | null;
  onChange: (image: AttachedImage | null) => void;
  /** The upload under way: its image, or null when it was refused. */
  onUpload: (upload: Promise<AttachedImage | null>) => void;
}) {
  const hintId = useId();
  const request = useRequest();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const upload = async (file: File): Promise<AttachedImage | null> => {
    setStatus({ kind: "uploading" });
    const previewUrl = URL.createObjectURL(file);
    try {
      // The format and weight are known before decoding; the size after.
      const before = checkImage("promotion", {
        mediaType: file.type,
        byteSize: file.size,
        width: Number.POSITIVE_INFINITY,
        height: Number.POSITIVE_INFINITY,
      });
      if (before !== null) throw new UploadFailure(before);
      const { width, height } = await readImageDimensions(previewUrl);
      const refusal = checkImage("promotion", {
        mediaType: file.type,
        byteSize: file.size,
        width,
        height,
      });
      if (refusal !== null) throw new UploadFailure(refusal);
      const imageAssetId = await request(() =>
        uploadImage(file, "promotion", adminFetch),
      );
      const image = {
        imageAssetId,
        width,
        height,
        previewUrl,
        label: file.name,
      };
      onChange(image);
      setStatus({ kind: "idle" });
      return image;
    } catch (error) {
      URL.revokeObjectURL(previewUrl);
      setStatus({ kind: "failed", message: uploadFailureMessage(error) });
      return null;
    }
  };
  const choose = (file: File) => onUpload(upload(file));

  const onDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file !== undefined) choose(file);
  };

  const box = cn(
    "flex min-h-[150px] flex-col items-center justify-center gap-1.5 rounded-control border-[1.5px] border-dashed border-borde-fuerte bg-superficie-hundida p-4 text-center text-texto",
    status.kind === "failed" && "border-peligro",
  );

  return (
    <div className="flex flex-col gap-3.5 pt-1.5">
      <p className="tipo-titulo-bloque text-texto">Imagen</p>
      <input
        ref={input}
        type="file"
        accept={acceptedTypes}
        aria-label="Archivo de imagen"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file !== undefined) choose(file);
        }}
      />
      {status.kind === "uploading" ? (
        <div role="status" className={box}>
          <span
            aria-hidden="true"
            className="size-7 animate-[spin_0.8s_linear_infinite] rounded-full border-3 border-borde border-t-primario"
          />
          <p className="tipo-compacto-500">Subiendo la imagen…</p>
        </div>
      ) : value === null ? (
        <button
          type="button"
          data-testid="promotion-drop-target"
          aria-label="Sube una imagen"
          aria-describedby={hintId}
          onClick={() => input.current?.click()}
          onDragOver={(event) => event.preventDefault()}
          onDrop={onDrop}
          className={cn(box, "cursor-pointer focus-visible:shadow-foco")}
        >
          <Upload size={26} aria-hidden="true" />
          <span className="tipo-compacto-500">Sube una imagen</span>
          <span id={hintId} className="tipo-secundario">
            <span className="pointer-coarse:hidden">
              Arrastra el archivo o haz clic
            </span>
            <span className="hidden pointer-coarse:inline">
              Elige un archivo
            </span>{" "}
            · JPG, PNG o WebP horizontal, mínimo 1200 × 675 px
          </span>
        </button>
      ) : (
        <>
          <PromotionImagePreview image={value} />
          <div className="flex items-center gap-2.5">
            <Button
              variant="neutral"
              size="sm"
              onClick={() => input.current?.click()}
            >
              <Upload size={16} aria-hidden="true" />
              Cambiar imagen
            </Button>
            <TextLink
              danger
              onClick={() => {
                if (value.previewUrl.startsWith("blob:")) {
                  URL.revokeObjectURL(value.previewUrl);
                }
                onChange(null);
              }}
            >
              Quitar
            </TextLink>
          </div>
        </>
      )}
      {status.kind === "failed" ? (
        <InlineError>{status.message}</InlineError>
      ) : null}
    </div>
  );
}

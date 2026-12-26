import {
  getGetStaffPhotoUrl,
  type StaffPhotoDto,
} from "@pilates/api-contracts";
import { type ReactNode, useState } from "react";
import { cn } from "../lib/cn";
import { initials } from "../lib/initials";

// Initials are 12 px, 14 on a row's circle and 24 on the portrait; the 18 and 20 px dots are too small for any text on
// the scale, so they show the colour alone.
const sizes = {
  18: "size-[18px]",
  20: "size-5",
  32: "size-8 tipo-pastilla",
  36: "size-9 tipo-pastilla",
  40: "size-10 tipo-boton-chico",
  64: "size-16 tipo-titulo-seccion",
} as const;
const tiny = new Set([18, 20]);

/** A photo URL the admin-session cookie authenticates (same origin). */
const staffPhotoUrl = (
  photo: StaffPhotoDto,
  variant: "thumbnail" | "display" = "thumbnail",
) => getGetStaffPhotoUrl(photo.imageAssetId, { variant });

/**
 * FIX-041 (follow-up 242): a Staff Member's circle, her photo when she has
 * one, otherwise her initials on a soft circle. `src` overrides the stored
 * photo (the panel's preview while it uploads); `children` lays over it.
 */
export function StaffPhoto({
  name,
  photo,
  size,
  variant = size === 64 ? "display" : "thumbnail",
  src,
  className,
  children,
}: {
  name: string;
  photo: StaffPhotoDto | null | undefined;
  size: keyof typeof sizes;
  variant?: "thumbnail" | "display";
  src?: string;
  className?: string;
  children?: ReactNode;
}) {
  const shown =
    src ?? (photo == null ? undefined : staffPhotoUrl(photo, variant));
  // A photo replaced or removed meanwhile answers 404: show the initials.
  const [failed, setFailed] = useState<string>();
  return (
    <span
      data-photo=""
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-suave text-texto",
        sizes[size],
        className,
      )}
    >
      {shown === undefined || shown === failed ? (
        tiny.has(size) ? null : (
          <span aria-hidden="true">{initials(name)}</span>
        )
      ) : (
        <img
          src={shown}
          onError={() => setFailed(shown)}
          alt={`Foto de ${name}`}
          className="size-full rounded-full object-cover"
        />
      )}
      {children}
    </span>
  );
}

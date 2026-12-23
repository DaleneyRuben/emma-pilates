import type { StaffMemberDto } from "@pilates/api-contracts";
import { Camera } from "../../components/ui/icons";
import { useRef } from "react";
import { StaffPhoto } from "../../components/staff-photo";
import { fieldMessageClass } from "../../components/form/form";
import { Button } from "../../components/ui/button";
import { TextLink } from "../../components/ui/text-link";
import { staffPhotoAccept, useStaffPhoto } from "./use-staff-photo";

const busyLabels = {
  uploading: "Subiendo foto…",
  removing: "Quitando foto…",
} as const;

/**
 * FIX-041 (follow-ups 242, 247 and 345): the member panel opens with her
 * 64 px photo, «Cambiar foto», «Quitar foto» while a photo is attached, and
 * the file line. A deactivated account only shows it, beside her name.
 */
export function StaffPhotoBlock({ member }: { member: StaffMemberDto }) {
  const input = useRef<HTMLInputElement>(null);
  const { photo, status, choose, remove } = useStaffPhoto(member);
  const editable = member.status !== "deactivated";
  const busy = status.kind === "uploading" || status.kind === "removing";

  return (
    <div className="flex items-center gap-3.5">
      <StaffPhoto
        name={member.name}
        photo={status.kind === "removing" ? null : photo}
        src={status.kind === "uploading" ? status.previewUrl : undefined}
        size={64}
      >
        {status.kind === "uploading" ? (
          <span className="absolute inset-0 flex items-center justify-center bg-superficie/55">
            <span
              aria-hidden="true"
              className="size-6 animate-[spin_0.9s_linear_infinite] rounded-full border-[3px] border-suave border-t-primario"
            />
          </span>
        ) : null}
      </StaffPhoto>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {editable ? (
          <>
            <input
              ref={input}
              type="file"
              accept={staffPhotoAccept}
              aria-label="Archivo de la foto"
              className="sr-only"
              tabIndex={-1}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file !== undefined) void choose(file);
              }}
            />
            {busy ? (
              <span
                role="status"
                className="inline-flex min-h-[44px] items-center tipo-compacto-500 text-texto"
              >
                {busyLabels[status.kind]}
              </span>
            ) : (
              <span className="flex flex-wrap items-center gap-x-2.5">
                <Button
                  variant="neutral"
                  size="sm"
                  onClick={() => input.current?.click()}
                >
                  <Camera size={16} aria-hidden="true" />
                  Cambiar foto
                </Button>
                {photo === null ? null : (
                  <TextLink danger onClick={() => void remove()}>
                    Quitar foto
                  </TextLink>
                )}
              </span>
            )}
            {status.kind === "failed" ? (
              <p role="alert" className={fieldMessageClass}>
                {status.message}
              </p>
            ) : (
              <span className="tipo-secundario text-texto">
                JPG, PNG o WebP, hasta 5 MB.
              </span>
            )}
          </>
        ) : (
          <span className="tipo-titulo-bloque break-words text-texto">
            {member.name}
          </span>
        )}
      </div>
    </div>
  );
}

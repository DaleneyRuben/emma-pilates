import { formatListDate } from "@pilates/api-contracts";
import { Download, X } from "../../../components/ui/icons";
import type { ReactNode } from "react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { BodyScrollLock } from "../../../components/ui/body-scroll-lock";
import { buttonVariants } from "../../../components/ui/button";
import { closeButtonClass } from "../../../components/ui/sheet";
import { InlineError } from "../../../components/ui/inline-error";
import { NeutralNotice } from "../../../components/ui/neutral-notice";
import { TextLink } from "../../../components/ui/text-link";
import { cn } from "../../../lib/cn";

export type PayoutQrView =
  | { kind: "available"; imageUrl: string }
  | { kind: "flagged"; reportedAt: string; reason: string | null };

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

const fileName = (name: string) =>
  `qr-cobro-${name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}.jpg`;

// FIX-072, follow-up 276: a person's payout QR as the studio QR card draws it
// (follow-up 95: whole, Ampliar, Guardar QR), or why there is none to pay to.
// Owner, 2026-11-28: no last valid day; a QR with a reported problem is never
// drawn, so nobody transfers to an account that does not work.
export function PayoutQrCard({
  onReport,
  report,
  staffName,
  qr,
  reporting = false,
  compact = false,
}: {
  /** The report panel is open under the links. */
  reporting?: boolean;
  /** A smaller QR, in the form that pays her month. */
  compact?: boolean;
  /** «Avisar que el QR tiene un problema» (RW-sueldos-registrar-qr). */
  onReport?: () => void;
  /** The open report panel, drawn under the links (RW-sueldos-qr-avisar). */
  report?: ReactNode;
  staffName: string;
  qr: PayoutQrView | null;
}) {
  const [enlarged, setEnlarged] = useState(false);
  const name = firstName(staffName);
  const label = `QR de cobro de ${staffName}`;

  if (qr === null) {
    return (
      <NeutralNotice icon="info" still>
        <strong className="tipo-compacto-500">Sin QR de cobro.</strong>{" "}
        {`${name} todavía no subió su QR de cobro. Pídele que lo suba en la app, en Perfil › Mi QR de cobro.`}
      </NeutralNotice>
    );
  }
  if (qr.kind === "flagged") {
    const said =
      qr.reason === null
        ? "."
        : `: «${qr.reason}»${/[.!?…]$/.test(qr.reason) ? "" : "."}`;
    return (
      <InlineError still>
        <strong className="tipo-compacto-500">
          Le avisaste que su QR tiene un problema.
        </strong>{" "}
        {`Se lo avisaste a ${name} el ${formatListDate(qr.reportedAt)}${said} No mostramos este QR hasta que suba uno nuevo; cuando lo suba, aparece aquí.`}
      </InlineError>
    );
  }

  const src = `${qr.imageUrl}?variant=readable`;
  return (
    <div className="flex flex-col gap-3 rounded-tarjeta border border-borde bg-superficie p-3.5 text-texto">
      <div
        className={cn("flex gap-3", compact ? "items-center" : "items-start")}
      >
        <button
          type="button"
          onClick={() => setEnlarged(true)}
          className="flex-none cursor-zoom-in overflow-hidden rounded-[12px] border border-borde bg-superficie focus-visible:shadow-foco"
        >
          <img
            src={src}
            alt={label}
            className={cn(
              compact ? "size-[104px]" : "size-[150px]",
              "object-contain",
            )}
          />
        </button>
        <div className="flex min-w-0 flex-1 flex-col items-start">
          <span className="tipo-compacto-500">{label}</span>
          <TextLink onClick={() => setEnlarged(true)}>Ampliar</TextLink>
          <TextLink asChild>
            <a href={src} download={fileName(staffName)}>
              Guardar QR
            </a>
          </TextLink>
          {onReport === undefined ? null : (
            <TextLink aria-expanded={reporting} onClick={onReport}>
              Avisar que el QR tiene un problema
            </TextLink>
          )}
        </div>
      </div>
      {report}
      <Dialog.Root open={enlarged} onOpenChange={setEnlarged}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-scrim-fuerte" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100svh-32px)] w-[min(440px,calc(100vw-40px))] -translate-x-1/2 -translate-y-1/2 flex-col gap-3.5 overflow-y-auto rounded-tarjeta bg-superficie p-5 text-texto outline-none"
          >
            <BodyScrollLock />
            <div className="flex items-center gap-2.5">
              <Dialog.Title className="flex-1 tipo-titulo-seccion">
                {label}
              </Dialog.Title>
              <Dialog.Close
                aria-label="Cerrar"
                className={cn(closeButtonClass, "-mr-2 shrink-0")}
              >
                <X size={22} aria-hidden="true" />
              </Dialog.Close>
            </div>
            <img
              src={src}
              alt=""
              className="aspect-square w-[min(360px,100%)] self-center rounded-[16px] border border-borde object-contain"
            />
            <a
              href={src}
              download={fileName(staffName)}
              className={buttonVariants({ variant: "secondary" })}
            >
              <Download aria-hidden="true" />
              Guardar QR
            </a>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

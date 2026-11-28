import { formatListDate } from "@pilates/api-contracts";
import { AlertCircle, Download, Maximize2, QrCode, X } from "lucide-react";
import type { ReactNode } from "react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { BodyScrollLock } from "../../../components/ui/body-scroll-lock";
import { buttonVariants } from "../../../components/ui/button";
import { closeButtonClass } from "../../../components/ui/sheet";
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

// Follow-up 285: Ampliar and Guardar QR are links (`enlace`); hover
// thickens the underline and never changes the colour (rule 6).
const actionClass = "inline-flex h-[44px] items-center gap-1.5";

function Notice({
  tone,
  title,
  children,
}: {
  tone: "neutral" | "error";
  title: string;
  children: string;
}) {
  const Icon = tone === "error" ? AlertCircle : QrCode;
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-marco border border-dashed p-5 tipo-compacto text-texto",
        tone === "error"
          ? "border-borde-fuerte bg-aviso"
          : "border-borde-fuerte bg-superficie",
      )}
    >
      <Icon
        size={28}
        strokeWidth={1.4}
        aria-hidden="true"
        className="text-texto"
      />
      <span className="tipo-titulo-fila">{title}</span>
      <span>{children}</span>
    </div>
  );
}

// FIX-072, follow-up 276: a person's payout QR as the studio QR card draws it
// (follow-up 95: whole, Ampliar, Guardar QR), or why there is none to pay to.
// Owner, 2026-11-28: no last valid day; a QR with a reported problem is never
// drawn, so nobody transfers to an account that does not work.
export function PayoutQrCard({
  onReport,
  report,
  staffName,
  qr,
  compact = false,
}: {
  /** RW-sueldos-personal-nutricionista: the QR beside her name and links. */
  compact?: boolean;
  /** «Avisar que el QR tiene un problema» (RW-sueldos-registrar-qr). */
  onReport?: () => void;
  /** The open report panel, drawn in place of the link (RW-sueldos-qr-avisar). */
  report?: ReactNode;
  staffName: string;
  qr: PayoutQrView | null;
}) {
  const [enlarged, setEnlarged] = useState(false);
  const name = firstName(staffName);
  const label = `QR de cobro de ${staffName}`;

  if (qr === null) {
    return (
      <Notice tone="neutral" title="Sin QR de cobro">
        {`${name} todavía no subió su QR de cobro. Pídele que lo suba en la app, en Perfil › Mi QR de cobro.`}
      </Notice>
    );
  }
  if (qr.kind === "flagged") {
    const said = qr.reason === null ? "." : `: «${qr.reason}»`;
    return (
      <Notice tone="error" title="Le avisaste que su QR tiene un problema">
        {`Se lo avisaste a ${name} el ${formatListDate(qr.reportedAt)}${said} No mostramos este QR hasta que suba uno nuevo; cuando lo suba, aparece aquí.`}
      </Notice>
    );
  }

  const src = `${qr.imageUrl}?variant=readable`;
  const save = (
    <TextLink asChild className={actionClass}>
      <a href={src} download={fileName(staffName)}>
        <Download size={16} strokeWidth={1.3} aria-hidden="true" />
        Guardar QR
      </a>
    </TextLink>
  );

  const enlarge = (
    <TextLink onClick={() => setEnlarged(true)} className={actionClass}>
      <Maximize2 size={16} strokeWidth={1.3} aria-hidden="true" />
      Ampliar
    </TextLink>
  );
  const reportLink =
    report ??
    (onReport === undefined ? null : (
      <TextLink onClick={onReport} className={actionClass}>
        <AlertCircle size={16} strokeWidth={1.3} aria-hidden="true" />
        Avisar que el QR tiene un problema
      </TextLink>
    ));
  const image = (size: string) => (
    <button
      type="button"
      onClick={() => setEnlarged(true)}
      className="flex-none cursor-zoom-in"
    >
      <img src={src} alt={label} className={cn(size, "object-contain")} />
    </button>
  );

  return (
    <div
      className={
        compact
          ? "flex flex-wrap items-center gap-x-[18px] gap-y-2 rounded-tarjeta px-[18px] py-3.5 inset-ring-[1.5px] inset-ring-borde"
          : "flex flex-col items-center gap-2.5 rounded-tarjeta bg-superficie shadow-tarjeta p-[22px]"
      }
    >
      {compact ? (
        <>
          {image("size-[104px]")}
          <div className="flex min-w-0 flex-1 flex-col items-start">
            <span className="tipo-titulo-fila text-texto">{label}</span>
            {enlarge}
            {reportLink}
          </div>
        </>
      ) : (
        <>
          {image("size-[190px]")}
          <div className="flex justify-center gap-6">
            {enlarge}
            {save}
          </div>
          <span className="text-center tipo-secundario text-texto">
            {label}
          </span>
          {reportLink}
        </>
      )}
      <Dialog.Root open={enlarged} onOpenChange={setEnlarged}>
        <Dialog.Portal>
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-50 flex flex-col items-center gap-5 overflow-y-auto bg-superficie p-6 outline-none"
          >
            <BodyScrollLock />
            <div className="flex w-full items-center gap-3">
              <Dialog.Title className="flex-1 tipo-titulo-seccion text-texto">
                {label}
              </Dialog.Title>
              <Dialog.Close aria-label="Cerrar" className={closeButtonClass}>
                <X size={16} strokeWidth={1.6} aria-hidden="true" />
              </Dialog.Close>
            </div>
            <img
              src={src}
              alt=""
              className="size-[min(520px,100%)] object-contain"
            />
            <a
              href={src}
              download={fileName(staffName)}
              className={buttonVariants({ variant: "primary" })}
            >
              <Download size={16} strokeWidth={1.6} aria-hidden="true" />
              Guardar QR
            </a>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

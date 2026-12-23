import { useState, type ReactNode } from "react";
import { Button } from "../components/ui/button";
import { CircleAlert, FileText, RefreshCw } from "../components/ui/icons";
import { TextLink } from "../components/ui/text-link";
import { ReceiptDialog } from "./receipt-dialog";

const formats: Record<string, string> = {
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/webp": "WEBP",
};

const boxClass =
  "flex items-start gap-2 rounded-control border border-borde bg-superficie p-3 tipo-compacto text-texto";

type ReceiptViewerProps = {
  /** The authenticated, never-cached receipt route; null once deleted. */
  receiptUrl: string | null;
  /** False when the transfer never had a receipt. */
  receiptMissing?: boolean;
  mediaType: string | undefined;
  clientName: string;
  /** What to check on it: how it was sent, the amount and when. */
  details: readonly string[];
  /** Reads the review again, so an ended session or a deleted receipt shows. */
  onRetry: () => Promise<unknown>;
};

/**
 * AW29 with follow-up 21: the receipt the Administrator checks against the
 * bank, and "Ver en grande" above the panel. The image comes straight from
 * the backend's private route with the session cookie and `no-store`
 * (ADR-0026, ADR-0063); nothing keeps a copy of it.
 */
export function ReceiptViewer({
  receiptUrl,
  receiptMissing = false,
  mediaType,
  clientName,
  details,
  onRetry,
}: ReceiptViewerProps) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [enlarged, setEnlarged] = useState(false);
  const label = `Comprobante de ${clientName}`;
  const caption = `Comprobante · ${formats[mediaType ?? ""] ?? "imagen"}`;

  if (receiptUrl === null) {
    return (
      <ReceiptSection>
        <p className={boxClass}>
          <FileText size={18} aria-hidden="true" className="shrink-0" />
          {receiptMissing
            ? "Todavía no hay comprobante."
            : "El comprobante ya no está disponible."}
        </p>
      </ReceiptSection>
    );
  }

  if (failed) {
    return (
      <ReceiptSection>
        <div role="alert" className={boxClass}>
          <CircleAlert size={18} aria-hidden="true" className="shrink-0" />
          <div className="flex flex-col items-start gap-1.5">
            <p>No pudimos mostrar el comprobante.</p>
            <Button
              variant="neutral"
              size="sm"
              onClick={() =>
                void onRetry().then(() => {
                  setAttempt((count) => count + 1);
                  setFailed(false);
                })
              }
            >
              <RefreshCw aria-hidden="true" />
              Reintentar
            </Button>
          </div>
        </div>
      </ReceiptSection>
    );
  }

  return (
    <ReceiptSection
      action={
        <TextLink onClick={() => setEnlarged(true)}>Ver en grande</TextLink>
      }
    >
      <button
        type="button"
        onClick={() => setEnlarged(true)}
        className="flex items-center gap-3.5 rounded-tarjeta border border-borde bg-superficie p-3 text-left focus-visible:shadow-foco"
      >
        <img
          key={attempt}
          src={receiptUrl}
          alt={label}
          onError={() => setFailed(true)}
          className="h-28 w-[84px] shrink-0 rounded-[10px] border border-borde object-cover"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 tipo-secundario tabular">
          {details.map((detail, index) => (
            <span
              key={detail}
              className={index === 0 ? "tipo-compacto-500" : undefined}
            >
              {detail}
            </span>
          ))}
          <span>{caption}</span>
        </span>
      </button>
      <ReceiptDialog
        open={enlarged}
        onOpenChange={setEnlarged}
        src={receiptUrl}
        alt={`${label}, ampliado`}
        caption={caption}
      />
    </ReceiptSection>
  );
}

function ReceiptSection({
  action,
  children,
}: {
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-1.5">
      <div className="flex min-h-[44px] items-center justify-between gap-3">
        <h3 className="tipo-titulo-bloque">Comprobante</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

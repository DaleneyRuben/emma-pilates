import { useContext, useState, type ReactNode } from "react";
import { InColumnContext } from "../components/panel/in-column-context";
import { Button } from "../components/ui/button";
import { ZoomIn } from "../components/ui/icons";
import { cn } from "../lib/cn";
import { ReceiptDialog } from "./receipt-dialog";
import { receiptPlaceClass } from "./review-layout";

const formats: Record<string, string> = {
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/webp": "WebP",
};

type ReceiptViewerProps = {
  /** The authenticated, never-cached receipt route; null once deleted. */
  receiptUrl: string | null;
  /** False when the transfer never had a receipt. */
  receiptMissing?: boolean;
  mediaType: string | undefined;
  clientName: string;
  /** Its height on the phone: less when there is more to read under it. */
  room?: "whole" | "notice" | "reason";
  /** Reads the review again, so an ended session or a deleted receipt shows. */
  onRetry: () => Promise<unknown>;
};

const phoneHeights = {
  whole: "max-h-[430px]",
  notice: "max-h-[330px]",
  reason: "max-h-[300px]",
};

/**
 * AW29 (1A): the whole receipt the Administrator checks against the bank,
 * with a magnifier that opens it large. The image comes straight from the
 * backend's private route with the session cookie and `no-store` (ADR-0026,
 * ADR-0063); nothing keeps a copy of it.
 */
export function ReceiptViewer({
  receiptUrl,
  receiptMissing = false,
  mediaType,
  clientName,
  room = "whole",
  onRetry,
}: ReceiptViewerProps) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [enlarged, setEnlarged] = useState(false);
  const place = receiptPlaceClass(useContext(InColumnContext));
  const label = `Comprobante de ${clientName}`;
  const caption = `Comprobante · ${formats[mediaType ?? ""] ?? "imagen"}`;

  if (receiptUrl === null) {
    return (
      <EmptyPlace className={cn("h-[140px]", place)}>
        <p>
          {receiptMissing
            ? "Todavía no hay comprobante."
            : "El comprobante ya no está disponible."}
        </p>
      </EmptyPlace>
    );
  }

  if (failed) {
    return (
      <EmptyPlace alert className={cn("h-[220px]", place)}>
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
          Reintentar
        </Button>
      </EmptyPlace>
    );
  }

  return (
    <div
      className={cn(
        "relative flex justify-center min-[700px]:overflow-hidden min-[700px]:rounded-control min-[700px]:border min-[700px]:border-borde min-[700px]:bg-superficie-hundida",
        place,
      )}
    >
      <img
        key={attempt}
        src={receiptUrl}
        alt={label}
        onError={() => setFailed(true)}
        // The magnifier is the way in for the keyboard and screen readers.
        onClick={() => setEnlarged(true)}
        className={cn(
          "max-w-full cursor-zoom-in rounded-control border border-borde min-[700px]:size-full min-[700px]:max-h-none min-[700px]:rounded-none min-[700px]:border-0 min-[700px]:object-contain",
          phoneHeights[room],
        )}
      />
      <button
        type="button"
        aria-label="Ver en grande"
        onClick={() => setEnlarged(true)}
        className="absolute right-2.5 bottom-2.5 flex size-11 items-center justify-center rounded-full border border-borde-fuerte bg-superficie text-texto focus-visible:shadow-foco"
      >
        <ZoomIn size={20} aria-hidden="true" />
      </button>
      <ReceiptDialog
        open={enlarged}
        onOpenChange={setEnlarged}
        src={receiptUrl}
        alt={`${label}, ampliado`}
        caption={caption}
      />
    </div>
  );
}

/** The receipt's place when there is no picture in it. */
function EmptyPlace({
  alert = false,
  className,
  children,
}: {
  alert?: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      role={alert ? "alert" : undefined}
      className={cn(
        "flex flex-col items-center justify-center gap-3.5 rounded-control border border-borde bg-superficie-hundida px-[22px] text-center tipo-compacto text-texto",
        className,
      )}
    >
      {children}
    </div>
  );
}

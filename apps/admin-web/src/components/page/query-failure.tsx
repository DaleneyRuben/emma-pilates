import { type Icon, CircleAlert, Lock } from "../ui/icons";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Button } from "../ui/button";
import { isForbidden } from "./is-forbidden";
import { LoadingArea, LoadingRows } from "./loading-area";

/**
 * An error that takes a page's or a panel's place (345): no box, a glyph.
 * What did not load is red on a pink disc, as in the apps (owner, 1 Jan 2027).
 */
export function FailureMessage({
  icon: Icon,
  title,
  nested = false,
  failed = true,
  children,
  action,
}: {
  icon: Icon;
  title?: string;
  /** Under a page that already has its own first heading. */
  nested?: boolean;
  /** False where nothing failed: she may not see it. */
  failed?: boolean;
  children: ReactNode;
  action?: ReactNode;
}) {
  const Heading = nested ? "h2" : "h1";
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-2.5 py-8 text-center md:px-2",
        failed ? "text-peligro" : "text-texto",
      )}
    >
      <span
        className={cn(
          "flex size-16 items-center justify-center rounded-full",
          failed ? "border border-destacado bg-suave" : "bg-superficie",
        )}
      >
        <Icon size={30} strokeWidth={1.7} aria-hidden="true" />
      </span>
      {title === undefined ? null : (
        <Heading className="tipo-titulo-seccion">{title}</Heading>
      )}
      <p className="max-w-[480px] tipo-cuerpo">{children}</p>
      {action === undefined ? null : (
        <div className="mt-2 max-[699.98px]:w-full max-[699.98px]:[&>*]:w-full">
          {action}
        </div>
      )}
    </div>
  );
}

/**
 * A read that failed: a 403 means this Administrator can no longer act here
 * (ADR-0054 decides on current data), anything else may pass on a retry.
 */
export function QueryFailure({
  error,
  what,
  onRetry,
}: {
  error: unknown;
  /** Completes "No pudimos cargar …", e.g. "las sucursales". */
  what: string;
  onRetry: () => void;
}) {
  if (isForbidden(error)) {
    return (
      <FailureMessage icon={Lock} failed={false}>
        No tienes permiso para ver esta sección.
      </FailureMessage>
    );
  }

  return (
    <FailureMessage
      icon={CircleAlert}
      action={<Button onClick={onRetry}>Reintentar</Button>}
    >
      No pudimos cargar {what}.
    </FailureMessage>
  );
}

/** A page, a tab or a panel waiting for its first read (WEB-045). */
export function LoadingNotice({
  children,
  rows,
  written = false,
}: {
  children: string;
  /** How many rows to draw; a panel's block shows fewer. */
  rows?: number;
  /** The words are read on screen too, over rows without a frame. */
  written?: boolean;
}) {
  if (written) {
    return (
      <LoadingArea label={children} delayed>
        <div className="flex flex-col gap-1.5">
          <p className="tipo-compacto-500 text-texto">{children}</p>
          <div className="px-4">
            <LoadingRows rows={rows ?? 2} />
          </div>
        </div>
      </LoadingArea>
    );
  }
  return <LoadingArea label={children} rows={rows} delayed />;
}

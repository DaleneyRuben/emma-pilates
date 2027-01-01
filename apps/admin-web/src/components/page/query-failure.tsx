import { type Icon, CircleAlert, Lock } from "../ui/icons";
import type { ReactNode } from "react";
import { Button } from "../ui/button";
import { isForbidden } from "./is-forbidden";
import { LoadingArea, LoadingRows } from "./loading-area";

/** An error that takes a page's or a panel's place (345): no box, a glyph. */
export function FailureMessage({
  icon: Icon,
  title,
  nested = false,
  children,
  action,
}: {
  icon: Icon;
  title?: string;
  /** Under a page that already has its own first heading. */
  nested?: boolean;
  children: ReactNode;
  action?: ReactNode;
}) {
  const Heading = nested ? "h2" : "h1";
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-2.5 py-8 md:px-2 text-center text-texto"
    >
      <span className="flex size-16 items-center justify-center rounded-full bg-superficie">
        <Icon size={30} strokeWidth={1.7} aria-hidden="true" />
      </span>
      {title === undefined ? null : (
        <Heading className="tipo-titulo-seccion">{title}</Heading>
      )}
      <p className="max-w-[480px] tipo-cuerpo">{children}</p>
      {action === undefined ? null : (
        <div className="mt-2 max-md:w-full max-md:[&>*]:w-full">{action}</div>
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
      <FailureMessage icon={Lock}>
        No tienes permiso para ver esta sección.
      </FailureMessage>
    );
  }

  return (
    <FailureMessage
      icon={CircleAlert}
      action={
        <Button variant="outline" onClick={onRetry}>
          Reintentar
        </Button>
      }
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

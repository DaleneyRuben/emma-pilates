import { ShieldOff } from "lucide-react";
import { type Icon, CircleAlert } from "../ui/icons";
import type { ReactNode } from "react";
import { Button } from "../ui/button";
import { isForbidden } from "./is-forbidden";
import { LoadingArea } from "./loading-area";

/** An error that takes a page's or a panel's place (345): no box, a glyph. */
export function FailureMessage({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: Icon;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-2.5 px-2 py-8 text-center text-texto"
    >
      <span className="flex size-16 items-center justify-center rounded-full bg-superficie">
        <Icon size={30} strokeWidth={1.7} aria-hidden="true" />
      </span>
      {title === undefined ? null : <h1 className="tipo-cifra">{title}</h1>}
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
      <FailureMessage icon={ShieldOff}>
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
}: {
  children: string;
  /** How many rows to draw; a panel's block shows fewer. */
  rows?: number;
}) {
  return <LoadingArea label={children} rows={rows} delayed />;
}

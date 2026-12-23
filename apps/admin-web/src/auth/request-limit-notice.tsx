import { WarningRow } from "./auth-notices";
import { formatWait } from "./use-countdown";

/**
 * A server limit: what happened, then only the wait the server's
 * Retry-After gave (AW30, AW24).
 */
export function WaitNotice({
  message,
  seconds,
  waitLabel,
}: {
  message: string;
  seconds: number;
  /** The start of the countdown line, such as «Podrás pedirlo en». */
  waitLabel: string;
}) {
  return (
    <div role="status" className="flex flex-col gap-3.5">
      <WarningRow role={null}>{message}</WarningRow>
      <span className="tipo-compacto-500 tabular">
        {`${waitLabel} ${formatWait(seconds)}.`}
      </span>
    </div>
  );
}

// AW30: a device or network limit (BE-012).
export function RequestLimitNotice({ seconds }: { seconds: number }) {
  return (
    <WaitNotice
      message="Demasiadas solicitudes. Intenta de nuevo en un momento; si ya recibiste un enlace, sigue sirviendo."
      seconds={seconds}
      waitLabel="Podrás pedirlo en"
    />
  );
}

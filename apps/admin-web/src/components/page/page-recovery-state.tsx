import { Button } from "../ui/button";
import { CircleAlert } from "../ui/icons";
import { FailureMessage } from "./query-failure";

/**
 * Design follow-up 105: the message with an action drawn
 * where a page failed while rendering (WEB-032). Only the content
 * area is replaced; the shell around it stays. The error itself reaches
 * error monitoring through React's root caught-error handler (EXT-011), so
 * nothing is reported here.
 */
export function PageRecoveryState({ reset }: { reset: () => void }) {
  return (
    <FailureMessage
      icon={CircleAlert}
      title="Algo salió mal"
      action={
        <Button variant="outline" onClick={reset}>
          Reintentar
        </Button>
      }
    >
      No pudimos mostrar esta página. Inténtalo de nuevo; si vuelve a pasar,
      recarga la página.
    </FailureMessage>
  );
}

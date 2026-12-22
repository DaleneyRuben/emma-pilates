import { LoadingArea } from "./loading-area";

/**
 * A page whose chunk is slow to arrive (WEB-035). The router already waits
 * 400 ms before drawing it, so it adds no wait of its own.
 */
export function PagePendingState() {
  return <LoadingArea label="Cargando la página" delayed={false} />;
}

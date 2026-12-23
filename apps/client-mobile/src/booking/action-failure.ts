import { failedToConnect } from "@pilates/mobile-core";

/** What went wrong and what to do: check the connection when the server never answered. */
export function actionFailure(what: string, error: unknown): string {
  return `${what} ${failedToConnect(error) ? "Revisa tu conexión e inténtalo otra vez." : "Inténtalo de nuevo."}`;
}

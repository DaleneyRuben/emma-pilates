import { lazyRouteComponent } from "@tanstack/react-router";
import { UnreachedPage } from "./unreached-page";

/**
 * A page in its own chunk (ADR-0023). The router reloads the window when a
 * chunk is missing, which is right after a release; without a connection
 * that would lose the web itself (6-12), so the page says it could not be
 * shown instead, inside the shell.
 */
export const lazyPage = <Page extends Record<string, unknown>>(
  importer: () => Promise<Page>,
  name: keyof Page & string,
) =>
  lazyRouteComponent(
    () =>
      importer().catch((error: unknown) => {
        if (navigator.onLine) throw error;
        return { [name]: UnreachedPage } as unknown as Page;
      }),
    name as never,
  );

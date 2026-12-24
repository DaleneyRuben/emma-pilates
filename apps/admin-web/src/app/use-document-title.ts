import { useEffect } from "react";

const studio = "Emma Pilates Studio";

/** The browser tab names the page first: "Gastos · Emma Pilates Studio". */
export function useDocumentTitle(page: string | undefined): void {
  useEffect(() => {
    document.title =
      page === undefined ? `${studio} · Administración` : `${page} · ${studio}`;
  }, [page]);
}

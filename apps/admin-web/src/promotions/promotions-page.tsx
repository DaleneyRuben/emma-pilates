import type { AdminPromotionDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "../components/ui/icons";
import { useState } from "react";
import { isForbidden } from "../components/page/is-forbidden";
import { PageHeader } from "../components/page/page-header";
import { PageNotice } from "../components/page/page-notice";
import { LoadingNotice, QueryFailure } from "../components/page/query-failure";
import { PageWithPanel } from "../components/panel/page-with-panel";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/ui/empty-state";
import { PromotionCardList } from "./promotion-card-list";
import { carouselSubtitle } from "./promotion-format";
import { PromotionPanelForm } from "./promotion-panel";
import { promotionListQueryOptions } from "./promotion-queries";

type Panel =
  { kind: "closed" } | { kind: "open"; promotion?: AdminPromotionDto };

function EmptyCarousel() {
  return (
    <EmptyState title="Todavía no hay promociones.">
      Crea la primera con «Nueva promoción»; las clientas la verán en el inicio
      de la app cuando la publiques.
    </EmptyState>
  );
}

// AW17: the carousel the Client Home shows (Client 02), as a list of cards
// in carousel order rather than the usual table, because the order is the
// thing being edited.
export function PromotionsPage() {
  const query = useQuery(promotionListQueryOptions());
  const forbidden = isForbidden(query.error);
  const [panel, setPanel] = useState<Panel>({ kind: "closed" });
  const [opener, setOpener] = useState<Element | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const open = (promotion?: AdminPromotionDto) => {
    setNotice(null);
    setOpener(document.activeElement);
    setPanel({ kind: "open", promotion });
  };
  const close = () => setPanel({ kind: "closed" });
  const editing = panel.kind === "open" ? panel.promotion : undefined;
  const position =
    editing === undefined
      ? 0
      : (query.data?.findIndex((item) => item.id === editing.id) ?? -1) + 1;

  return (
    <article className="flex flex-col gap-5">
      <PageHeader
        title="Promociones"
        subtitle={
          query.data === undefined
            ? undefined
            : carouselSubtitle(query.data.length)
        }
        actions={
          forbidden ? undefined : (
            // FIX-065: the contacts are Clientas › Cuenta cerrada now.
            <Button
              variant={panel.kind === "open" ? "secondary" : "primary"}
              onClick={() => open()}
            >
              <Plus size={16} aria-hidden="true" />
              Nueva promoción
            </Button>
          )
        }
      />
      {notice === null ? null : <PageNotice>{notice}</PageNotice>}
      <PageWithPanel
        panel={
          panel.kind === "closed"
            ? null
            : {
                key: editing?.id ?? "new",
                title:
                  editing === undefined
                    ? "Nueva promoción"
                    : "Editar promoción",
                line:
                  editing === undefined
                    ? "Entrará al final del carrusel"
                    : `Posición ${position} en el carrusel`,
                content: (
                  <PromotionPanelForm
                    promotion={editing}
                    onDone={(message) => {
                      close();
                      setNotice(message ?? null);
                    }}
                  />
                ),
              }
        }
        width={460}
        opener={opener}
        onClose={close}
      >
        {query.isPending ? (
          <LoadingNotice>Cargando promociones…</LoadingNotice>
        ) : query.isError ? (
          <QueryFailure
            error={query.error}
            what="las promociones"
            onRetry={() => void query.refetch()}
          />
        ) : query.data.length === 0 ? (
          <EmptyCarousel />
        ) : (
          <PromotionCardList promotions={query.data} onOpen={open} />
        )}
      </PageWithPanel>
    </article>
  );
}

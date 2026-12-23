import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { LoadingNotice, QueryFailure } from "../components/page/query-failure";
import { buttonVariants } from "../components/ui/button";
import { IconDisc } from "../components/ui/icon-disc";
import { Star } from "../components/ui/icons";
import { InlineError } from "../components/ui/inline-error";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { TextLink } from "../components/ui/text-link";
import {
  recommendationGroups,
  type RecommendationGroup,
} from "../recommendations/recommendation-groups";
import {
  dismissRecommendationRequest,
  recommendationsQueryOptions,
} from "../recommendations/recommendation-queries";
import { HomeSection } from "./home-section";

const shownGroups = 3;

class DismissFailure extends Error {
  readonly failed: number;
  readonly total: number;

  constructor(failed: number, total: number) {
    super("dismiss failed");
    this.failed = failed;
    this.total = total;
  }
}

const dismissFailureText = (error: unknown) =>
  error instanceof DismissFailure && error.total > 1
    ? `No pudimos descartar ${error.failed} de las ${error.total} recomendaciones.`
    : "No pudimos descartar la recomendación.";

function GroupCard({
  group,
  readOnly,
  pending,
  onDismiss,
}: {
  group: RecommendationGroup;
  readOnly: boolean;
  pending: boolean;
  onDismiss: (group: RecommendationGroup) => void;
}) {
  return (
    <li className="flex flex-col gap-2.5 rounded-tarjeta border border-borde bg-superficie p-4">
      <div className="flex items-start gap-3">
        <IconDisc>
          <Star size={20} aria-hidden="true" />
        </IconDisc>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="tipo-titulo-fila">{group.title}</p>
          <p className="tipo-secundario">{group.note}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 pl-[52px]">
        <Link
          to={group.link.to}
          search={"search" in group.link ? group.link.search : undefined}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {group.link.label}
        </Link>
        {readOnly ? null : (
          <TextLink
            aria-label={`Descartar: ${group.title}`}
            disabled={pending}
            onClick={() => onDismiss(group)}
          >
            Descartar
          </TextLink>
        )}
      </div>
    </li>
  );
}

/**
 * FIX-084 (Inicio A): the month's recommendations grouped by person or
 * type, without the settled ones, at most three cards; «Ver las N», beside
 * the title, opens them all in Informes, where Recalcular lives.
 */
export function HomeRecommendations({
  month,
  readOnly,
}: {
  month: string;
  readOnly: boolean;
}) {
  const queryClient = useQueryClient();
  const query = useQuery(recommendationsQueryOptions(month));
  // Each finding is its own request; the ones that fail are counted.
  const dismiss = useMutation({
    mutationFn: async (group: RecommendationGroup) => {
      const results = await Promise.allSettled(
        group.ids.map((id) => dismissRecommendationRequest(id)),
      );
      const failed = results.filter((r) => r.status === "rejected").length;
      if (failed > 0) throw new DismissFailure(failed, group.ids.length);
    },
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: recommendationsQueryOptions(month).queryKey,
      }),
  });
  const { groups, open } = recommendationGroups(
    query.data?.recommendations ?? [],
  );
  const shown = groups.slice(0, shownGroups);

  return (
    <HomeSection
      title="Recomendaciones"
      aside={
        open > shown.length ? (
          <TextLink asChild inline className="tipo-enlace">
            <Link to="/informes">{`Ver las ${open}`}</Link>
          </TextLink>
        ) : undefined
      }
    >
      {dismiss.isError ? (
        <InlineError>{dismissFailureText(dismiss.error)}</InlineError>
      ) : null}
      {query.isError ? (
        <QueryFailure
          error={query.error}
          what="las recomendaciones"
          onRetry={() => void query.refetch()}
        />
      ) : query.data === undefined ? (
        <LoadingNotice rows={2}>Cargando las recomendaciones…</LoadingNotice>
      ) : shown.length === 0 ? (
        <div className="flex flex-col rounded-tarjeta border border-borde bg-superficie px-3 pt-2 text-texto">
          <NeutralNotice still icon="check">
            Nada que revisar este mes.
          </NeutralNotice>
          <TextLink asChild className="self-start">
            <Link to="/informes">Ir a Informes</Link>
          </TextLink>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((group) => (
            <GroupCard
              key={group.key}
              group={group}
              readOnly={readOnly}
              pending={dismiss.isPending}
              onDismiss={(chosen) => dismiss.mutate(chosen)}
            />
          ))}
        </ul>
      )}
    </HomeSection>
  );
}

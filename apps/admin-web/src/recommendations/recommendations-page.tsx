import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { LoadingCards } from "../components/page/loading-tiles";
import { QueryFailure } from "../components/page/query-failure";
import { Button } from "../components/ui/button";
import { EmptyCard } from "../components/ui/empty-card";
import { IconDisc } from "../components/ui/icon-disc";
import { Check, Clock, Users, X, type Icon } from "../components/ui/icons";
import { InlineError } from "../components/ui/inline-error";
import { TextLink } from "../components/ui/text-link";
import { monthKpisQueryOptions } from "../indicators/indicator-queries";
import type { MonthWords } from "../indicators/month-words";
import { openFindings, settledFindings } from "./month-findings";
import type { RecommendationGroup } from "./recommendation-groups";
import {
  dismissRecommendationRequest,
  recommendationsQueryOptions,
  recomputeRecommendationsRequest,
} from "./recommendation-queries";

function Row({
  icon: RowIcon,
  title,
  note,
  children,
}: {
  icon: Icon;
  title: string;
  note: string;
  children?: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-start gap-x-3 gap-y-2.5 p-4 text-texto min-[700px]:flex-nowrap min-[700px]:items-center min-[700px]:gap-[18px] min-[700px]:px-5 min-[700px]:py-3.5">
      <IconDisc>
        <RowIcon size={20} aria-hidden="true" />
      </IconDisc>
      <div className="min-w-0 flex-[1_1_200px] wrap-break-word">
        <p className="tipo-titulo-fila">{title}</p>
        <p className="tipo-cuerpo">{note}</p>
      </div>
      {children === undefined ? null : (
        <div className="flex items-center gap-5 max-[699px]:ml-[52px]">
          {children}
        </div>
      )}
    </li>
  );
}

const listClass =
  "lineas-suaves [--linea-desde:68px] min-[700px]:[--linea-desde:78px] rounded-tarjeta border border-borde bg-superficie";

function OpenRow({
  group,
  readOnly,
  pending,
  onDismiss,
}: {
  group: RecommendationGroup;
  readOnly: boolean;
  pending: boolean;
  onDismiss: (ids: readonly string[]) => void;
}) {
  const { link } = group;
  return (
    <Row
      icon={group.kind === "schedule" ? Clock : Users}
      title={group.title}
      note={group.note}
    >
      <Button asChild variant="neutral" size="sm">
        <Link to={link.to} search={"search" in link ? link.search : undefined}>
          {link.label}
        </Link>
      </Button>
      {readOnly ? null : (
        <TextLink
          disabled={pending}
          aria-label={`Descartar: ${group.title}`}
          onClick={() => onDismiss(group.ids)}
        >
          Descartar
        </TextLink>
      )}
    </Row>
  );
}

/** Settles every finding of a row; the ones that fail stay on the list. */
const dismissAll = async (ids: readonly string[]) => {
  const outcomes = await Promise.allSettled(
    ids.map((id) => dismissRecommendationRequest(id)),
  );
  const failed = outcomes.find((outcome) => outcome.status === "rejected");
  if (failed !== undefined) throw failed.reason;
};

/**
 * AW44 inside Informes › El mes (9F): «Qué puedes hacer», for the month the
 * page shows. One row per Trainer and one for the Clients to write to.
 */
export function RecommendationsSection({
  month,
  words,
  readOnly = false,
}: {
  month: string;
  words: MonthWords;
  readOnly?: boolean;
}) {
  const queryClient = useQueryClient();
  const query = useQuery(recommendationsQueryOptions(month));
  const [showsSettled, setShowsSettled] = useState(false);
  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: recommendationsQueryOptions(month).queryKey,
    });
  // «Actualizar» refreshes the month's facts first, so its figures are read
  // again with the findings.
  const recompute = useMutation({
    mutationFn: () => recomputeRecommendationsRequest(month),
    onSuccess: () =>
      Promise.all([
        refresh(),
        queryClient.invalidateQueries({
          queryKey: monthKpisQueryOptions(month).queryKey,
        }),
      ]),
  });
  const dismiss = useMutation({ mutationFn: dismissAll, onSettled: refresh });
  const all = query.data?.recommendations ?? [];
  const settled = settledFindings(all);
  const open = openFindings(all);
  const settledShown = showsSettled && settled.length > 0;

  return (
    <section
      aria-labelledby="recomendaciones-del-mes"
      className="mt-2 flex flex-col gap-3.5"
    >
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-[22px] gap-y-2.5">
        <h2
          id="recomendaciones-del-mes"
          className="tipo-titulo-seccion text-texto"
        >
          Qué puedes hacer
        </h2>
        <div className="flex items-center gap-[22px]">
          {settled.length === 0 ? null : (
            <TextLink onClick={() => setShowsSettled(!settledShown)}>
              {settledShown ? "Pendientes" : "Resueltas"}
            </TextLink>
          )}
          {readOnly ? null : (
            <Button
              variant="neutral"
              size="sm"
              busy={recompute.isPending}
              onClick={() => recompute.mutate()}
            >
              Actualizar
            </Button>
          )}
        </div>
      </div>
      {recompute.isError ? (
        <InlineError>No pudimos actualizar las recomendaciones.</InlineError>
      ) : null}
      {dismiss.isError ? (
        <InlineError>No pudimos descartar la recomendación.</InlineError>
      ) : null}
      {query.isError ? (
        <QueryFailure
          error={query.error}
          what="las recomendaciones"
          onRetry={() => {
            void query.refetch();
          }}
        />
      ) : query.data === undefined ? (
        <LoadingCards count={2}>Cargando las recomendaciones…</LoadingCards>
      ) : settledShown ? (
        <ul className={listClass}>
          {settled.map(({ key, dismissed, title, note }) => (
            <Row
              key={key}
              icon={dismissed ? X : Check}
              title={title}
              note={note}
            />
          ))}
        </ul>
      ) : open.length === 0 ? (
        <EmptyCard>{`Nada que revisar ${words.when}.`}</EmptyCard>
      ) : (
        <ul className={listClass}>
          {open.map((group) => (
            <OpenRow
              key={group.key}
              group={group}
              readOnly={readOnly}
              pending={dismiss.isPending}
              onDismiss={(ids) => dismiss.mutate(ids)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

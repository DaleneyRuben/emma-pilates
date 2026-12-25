import {
  formatListDate,
  planEndingMessage,
  type PlanEndingDto,
  type PlanEndingDtoGroup,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import {
  LoadingNotice,
  QueryFailure,
} from "../../components/page/query-failure";
import { EmptyState } from "../../components/ui/empty-state";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import type { ContactTarget } from "../contact-alerts/contact-actions";
import { ContactRows } from "../contact-alerts/contact-rows";
import { plansEndingQueryOptions } from "./plans-ending-queries";

const groups: readonly (readonly [PlanEndingDtoGroup, string])[] = [
  ["within_7_days", "En 7 días, o con 2 clases o menos"],
  ["within_15_days", "En 15 días"],
  ["within_30_days", "En 30 días"],
];

const left = (classes: number): string =>
  classes === 0
    ? "no le quedan clases"
    : classes === 1
      ? "le queda 1 clase"
      : `le quedan ${classes} clases`;

const lines = (plan: PlanEndingDto): string[] => [
  `Vence el ${formatListDate(plan.planEndsOn)} · ${left(plan.classesLeft)}`,
  ...(plan.discountUntil === null
    ? []
    : [
        `Mantiene su 15 % si el próximo empieza hasta el ${formatListDate(plan.discountUntil)}`,
      ]),
];

/** «Por vencer»: who will need a Plan, by how soon. */
export function PlansEndingList({
  onLog,
}: {
  onLog: (person: ContactTarget) => void;
}) {
  const query = useQuery(plansEndingQueryOptions());
  if (query.isPending) {
    return <LoadingNotice>Cargando la lista…</LoadingNotice>;
  }
  if (query.isError) {
    return (
      <QueryFailure
        error={query.error}
        what="la lista"
        onRetry={() => void query.refetch()}
      />
    );
  }
  const { items } = query.data;
  if (items.length === 0) {
    return <EmptyState title="Ningún plan por vencer." />;
  }
  return (
    <>
      <NeutralNotice icon="info" still>
        No salen quienes ya pagaron su próximo plan.
      </NeutralNotice>
      {groups.map(([group, title]) => {
        const people = items.filter((item) => item.group === group);
        if (people.length === 0) return null;
        return (
          <section key={group} className="flex flex-col gap-3.5">
            <h2 className="mt-1.5 tipo-titulo-seccion">{title}</h2>
            <ContactRows
              people={people}
              lines={lines}
              message={planEndingMessage}
              onLog={onLog}
            />
          </section>
        );
      })}
    </>
  );
}

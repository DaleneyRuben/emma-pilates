import {
  type AdminEvaluationDto,
  type DayOffDto,
  formatDateTime,
  useListAdminEvaluations,
  useListDaysOff,
} from "@pilates/api-contracts";
import {
  BrandToast,
  ClientFace,
  EmptyState,
  FootScrollView,
  LoadingState,
  OutlinedButton,
  PersonAvatar,
  PrimaryButton,
  QueryFailure,
  Screen,
  spacing,
} from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import { type ReactNode, useMemo, useState } from "react";
import { StyleSheet } from "react-native";

import type { DaysOffRequestParams } from "../navigation/staff-route-params";
import { readFailed } from "../query-reads";
import { coverageLabel } from "../schedule/admin-evaluations";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { ActionBlock, bodyScroll, RowCard } from "../ui/card-pieces";
import { PersonRow } from "../ui/person-row";
import { AdministratorApiError, createAdministratorApi } from "./administrator-api";
import {
  affectedEvaluationsParams,
  daysOffRefusal,
  daysOffRequestLine,
  daysOffStateLabel,
} from "./days-off-format";
import { DaysOffRejectStep } from "./days-off-reject-step";
import {
  DataCard,
  FailureNotice,
  firstNameOf,
  PersonHero,
  ReviewColumn,
  RowTag,
} from "./review-pieces";

type Decision = "approve" | "reject";

/**
 * E-D44/D44T «Días libres»: a Nutritionist's request with the Evaluations it
 * touches, «Aprobar» or «Rechazar» (D44a, the same screen's second step).
 * The Administrator and the Coordinator decide it alike. OQ-23 (a): approving
 * releases a paid Evaluation, so the line says each Client picks another time.
 */
export function DaysOffRequestScreen({ route }: { route: { params: DaysOffRequestParams } }) {
  const navigation = useNavigation<{ goBack: () => void }>();
  const fetcher = useStaffFetcher();
  const api = useMemo(() => createAdministratorApi(fetcher), [fetcher]);
  const queryClient = useQueryClient();
  const requests = useListDaysOff({ fetcher, query: { refetchOnMount: "always" } });
  // Tester BUG9: the list leaves out a rejected request, so keep the one decided here.
  const [decided, setDecided] = useState<DayOffDto | null>(null);
  const dayOff =
    decided ??
    (requests.data?.status === 200
      ? requests.data.data.items.find((item) => item.dayOffId === route.params.dayOffId)
      : undefined);
  const evaluations = useListAdminEvaluations(
    dayOff === undefined ? undefined : affectedEvaluationsParams(dayOff),
    { fetcher, query: { enabled: dayOff !== undefined && dayOff.state === "pending" } },
  );
  const [rejecting, setRejecting] = useState(false);
  const [busy, setBusy] = useState<Decision | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const back = () => {
    if (rejecting && done === null) {
      setRejecting(false);
      setFailure(null);
    } else navigation.goBack();
  };
  const frame = (title: string, body: ReactNode) => (
    <Screen style={styles.screen} testID="days-off-request">
      <BackBar back={rejecting ? "Días libres" : undefined} onBack={back} title={title} />
      <ReviewColumn>{body}</ReviewColumn>
      {done === null ? null : <BrandToast onClose={() => navigation.goBack()} title={done} />}
    </Screen>
  );
  // A list read before the notice came does not hold it yet: only a fresh one
  // says that the request is gone.
  if (requests.isPending || (dayOff === undefined && requests.isFetching)) {
    return frame("Días libres", <LoadingState label="Cargando el pedido" />);
  }
  if (requests.isError || requests.data.status !== 200) {
    return frame(
      "Días libres",
      <QueryFailure label="No pudimos cargar el pedido." onRetry={() => void requests.refetch()} />,
    );
  }
  if (dayOff === undefined) {
    return frame(
      "Días libres",
      <EmptyState icon="calendar" title="Este pedido ya no existe." variant="plain" />,
    );
  }

  const name = firstNameOf(dayOff.nutritionistName);
  const decide = async (decision: Decision, reason?: string) => {
    setBusy(decision);
    setFailure(null);
    try {
      if (decision === "approve") await api.approveDaysOff(dayOff.dayOffId);
      else await api.rejectDaysOff(dayOff.dayOffId, reason ?? "");
      setDecided({
        ...dayOff,
        state: decision === "approve" ? "approved" : "rejected",
        rejectionReason: decision === "approve" ? null : (reason ?? null),
        decidedAt: new Date().toISOString(),
      });
      setRejecting(false);
      await queryClient.invalidateQueries();
      setDone(
        decision === "approve"
          ? `Aprobaste los días libres de ${name}.`
          : `Rechazaste el pedido de ${name}.`,
      );
    } catch (error) {
      setFailure(daysOffRefusal(error instanceof AdministratorApiError ? error.code : null));
    } finally {
      setBusy(null);
    }
  };

  if (rejecting) {
    return frame(
      "Rechazar el pedido",
      <DaysOffRejectStep
        busy={busy === "reject"}
        dayOff={dayOff}
        failure={failure}
        onReject={(reason) => void decide("reject", reason)}
      />,
    );
  }
  const pending = dayOff.state === "pending" && done === null;
  const evaluationsUnread = readFailed(evaluations);
  const affected =
    evaluations.data?.status === 200 ? evaluations.data.data.items : ([] as AdminEvaluationDto[]);
  return frame(
    "Días libres",
    <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
      <PersonHero
        face={<PersonAvatar name={dayOff.nutritionistName} onEmphasis photoUri={null} size={40} />}
        line={daysOffRequestLine(dayOff)}
        name={dayOff.nutritionistName}
        testID="days-off-hero"
      />
      <DataCard rows={dataRows(dayOff, pending && affected.length > 0)} testID="days-off-data" />
      {pending && affected.length > 0 ? (
        <RowCard label="Evaluaciones afectadas">
          {affected.map((evaluation) => (
            <PersonRow
              detail={formatDateTime(evaluation.startsAt)}
              face={
                <ClientFace
                  fetcher={fetcher}
                  name={evaluation.clientName}
                  photo={evaluation.clientPhoto}
                  size={40}
                />
              }
              key={evaluation.evaluationId}
              name={evaluation.clientName}
              testID={`days-off-evaluation-${evaluation.evaluationId}`}
              trailing={
                coverageLabel(evaluation) === null ? null : (
                  <RowTag label={coverageLabel(evaluation) ?? ""} />
                )
              }
            />
          ))}
        </RowCard>
      ) : null}
      {pending && evaluationsUnread ? (
        <QueryFailure
          label="No pudimos cargar las evaluaciones."
          onRetry={() => void evaluations.refetch()}
          variant="card"
        />
      ) : null}
      {pending ? (
        <ActionBlock>
          <FailureNotice message={failure} />
          <PrimaryButton
            busy={busy === "approve"}
            // Approving cancels them: never before she can see which ones.
            disabled={busy !== null || evaluations.data?.status !== 200}
            label="Aprobar"
            onPress={() => void decide("approve")}
          />
          <OutlinedButton
            disabled={busy !== null}
            label="Rechazar"
            onPress={() => {
              setFailure(null);
              setRejecting(true);
            }}
            tone="error"
          />
        </ActionBlock>
      ) : null}
    </FootScrollView>,
  );
}

/** «Si apruebas» only while evaluations would move; «Estado» once decided. */
function dataRows(dayOff: DayOffDto, withEvaluations: boolean) {
  return [
    ...(withEvaluations
      ? [{ label: "Si apruebas", value: "avisamos a cada clienta para que elija otro horario" }]
      : []),
    { label: "Motivo", value: dayOff.reason },
    ...(dayOff.state === "pending" ? [] : [{ label: "Estado", value: daysOffStateLabel(dayOff) }]),
    ...(dayOff.state === "rejected" && dayOff.rejectionReason
      ? [{ label: "Motivo del rechazo", value: dayOff.rejectionReason }]
      : []),
  ];
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: spacing.lg },
});

import {
  useGetSession,
  type SessionCancellationDto,
  type SessionDetailDto,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  colors,
  FootScrollView,
  formatTimeRange,
  IconRow,
  LoadingState,
  NoticeRow,
  PrimaryButton,
  QueryFailure,
  Screen,
  spacing,
  StateScreen,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import {
  CommonActions,
  useNavigation,
  type NavigationProp,
  type ParamListBase,
} from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll, RowCard } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { capacityLine } from "../ui/capacity-text";
import type { CancelSessionParams } from "../navigation/staff-route-params";
import { dayHeading } from "../ui/session-time";
import { ValueRow } from "../ui/value-row";
import { ReviewColumn } from "../ui/review-column";
import { AdministratorApiError, createAdministratorApi } from "./administrator-api";
import type { CancellableSession } from "./cancel-class-screen";
import { UnreachedClientRow } from "./unreached-client-row";
import { cancelledNote } from "./unreached-clients-copy";

/** What Cancelar clase shows of the class, from the picker or loaded by its id. */
type CancelTarget = Pick<
  CancellableSession,
  | "availableSeats"
  | "bookedCount"
  | "branchName"
  | "capacity"
  | "classTypeName"
  | "endsAt"
  | "id"
  | "startsAt"
  | "trainerName"
>;

const targetOf = (session: SessionDetailDto): CancelTarget => ({
  availableSeats: session.availableSeats,
  bookedCount: session.bookedCount,
  branchName: session.branch.name,
  capacity: session.capacity,
  classTypeName: session.classType.name,
  endsAt: session.endsAt,
  id: session.id,
  startsAt: session.startsAt,
  trainerName: session.trainerName,
});

// A server before 1.7.0 does not say whom the notice cannot reach.
type Cancelled = Pick<SessionCancellationDto, "affectedBookings"> & Partial<SessionCancellationDto>;

// Walkthrough 24: the app says the real reason for each refusal.
const cancelProblems: Record<string, string> = {
  booking_access_denied: "Tu cuenta no puede cancelar clases.",
  session_has_no_bookings: "El servidor todavía no deja cancelar una clase sin reservas.",
  session_not_cancellable: "Esta clase ya empezó o ya está cancelada.",
};

function refusal(error: unknown): string {
  if (error instanceof AdministratorApiError) {
    return (
      (error.code === null ? undefined : cancelProblems[error.code]) ??
      "El servidor no aceptó la cancelación. Inténtalo de nuevo en un momento."
    );
  }
  return "No hay conexión con el estudio. Revisa tu internet e inténtalo de nuevo.";
}

/**
 * S14 Cancelar clase (v2), with a short confirmation for an empty class. It
 * opens from «Cancelar una clase» with the chosen class, or from a class
 * roster (E-H12 «Cancelar esta clase») with only its id, and then loads it.
 */
export function CancelSessionScreen({ route }: { route: { params: CancelSessionParams } }) {
  const { params } = route;
  if ("session" in params)
    return <CancelSession besideList={params.besideList} session={params.session} />;
  return <CancelSessionById sessionId={params.sessionId} />;
}

function CancelSessionById({ sessionId }: { sessionId: string }) {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const fetcher = useStaffFetcher();
  const detail = useGetSession(sessionId, { fetcher });
  const loaded = detail.data?.status === 200 ? detail.data.data : null;
  // Once cancelled the server no longer finds the class: the one last read
  // stays, or its confirmation and whom to write to would go with it.
  const [last, setLast] = useState(loaded);
  if (loaded !== null && loaded !== last) setLast(loaded);
  const shown = loaded ?? last;
  if (shown !== null) return <CancelSession session={targetOf(shown)} />;
  return (
    <Screen style={styles.screen}>
      <BackBar column onBack={() => navigation.goBack()} title="Cancelar clase" />
      {detail.isPending ? (
        <LoadingState label="Cargando la clase" />
      ) : (
        <QueryFailure label="No pudimos cargar la clase." onRetry={() => void detail.refetch()} />
      )}
    </Screen>
  );
}

function CancelSession({
  besideList,
  session,
}: {
  besideList?: "every-branch" | "one-branch";
  session: CancelTarget;
}) {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const api = useMemo(() => createAdministratorApi(fetcher), [fetcher]);
  const [submitting, setSubmitting] = useState(false);
  const [cancelled, setCancelled] = useState<Cancelled | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  // «Clase» cannot load a cancelled class, so every way back skips it. Another
  // class opened while the answer was on its way stays.
  const leaveClassBehind = () =>
    navigation.dispatch((state) => {
      const routes = state.routes.filter(
        ({ name, params }) =>
          name !== "ClassRoster" ||
          (params as { sessionId?: string } | undefined)?.sessionId !== session.id,
      );
      return CommonActions.reset({ ...state, index: routes.length - 1, routes });
    });

  const cancel = async () => {
    setSubmitting(true);
    setFailure(null);
    try {
      const result: Cancelled = await api.cancelSession(session.id);
      leaveClassBehind();
      await queryClient.invalidateQueries();
      setCancelled(result);
    } catch (error) {
      setFailure(refusal(error));
    } finally {
      setSubmitting(false);
    }
  };

  const day = dayHeading(boliviaCivilDate(new Date(session.startsAt)));
  const time = formatTimeRange(session.startsAt, session.endsAt);
  const header = <BackBar column onBack={() => navigation.goBack()} title="Cancelar clase" />;

  // E-D15: the state card, whom to write to (idea 7), what was cancelled, and
  // one solid «Listo».
  if (cancelled !== null) {
    const unreached = cancelled.unreachedClients;
    return (
      <Screen style={styles.screen}>
        <BackBar column onBack={() => navigation.goBack()} />
        <ReviewColumn>
          {" "}
          <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
            <StateScreen
              discSize={56}
              icon="check"
              layout="result"
              note={cancelledNote(cancelled.affectedBookings, unreached)}
              testID="cancel-session-done"
              tightResult
              title="Clase cancelada"
            />
            <RowCard>
              {unreached?.map((client) => (
                <UnreachedClientRow
                  client={client}
                  key={client.clientId}
                  startsAt={session.startsAt}
                />
              ))}
              <ValueRow compact label="Clase" value={session.classTypeName} />
              <ValueRow compact label="Fecha" value={`${day} · ${time.split(" – ")[0]}`} />
            </RowCard>
            {/* Redesign (rule 27): the actions end the content, no footer panel. */}
            <View style={bodyScroll.end}>
              <PrimaryButton label="Listo" onPress={() => navigation.goBack()} />
            </View>
          </FootScrollView>
        </ReviewColumn>
      </Screen>
    );
  }

  const empty = session.bookedCount === 0;
  return (
    <Screen style={styles.screen}>
      {header}
      <ReviewColumn>
        {" "}
        <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          <View style={styles.card}>
            <Text variant="titulo-seccion">{session.classTypeName}</Text>
            <Text variant="cuerpo">{`${day} · ${time}`}</Text>
            <Text variant="cuerpo">
              {/* E-D14T: the list beside it names the Branch in its filter and says the places. */}
              {besideList === "one-branch"
                ? session.trainerName
                : `${session.trainerName} · ${session.branchName}`}
            </Text>
            {besideList === undefined ? (
              <Text variant="cuerpo">{capacityLine(session)}</Text>
            ) : null}
          </View>
          {empty ? null : (
            <RowCard label="Qué va a pasar">
              <IconRow
                disc
                icon="cross"
                label={
                  session.bookedCount === 1
                    ? "Se cancela la reserva"
                    : `Se cancelan las ${session.bookedCount} reservas`
                }
              />
              <IconRow disc icon="check" label="Cada clienta recupera su clase" />
              <IconRow disc icon="bell" label="A cada una le queda el aviso en su app" />
            </RowCard>
          )}
          {/* E-D14, E-D14a: the kit aviso with its rosa 200 rule (kept, OQ-24). */}
          <NoticeRow bordered message="No se puede deshacer." testID="cancel-session-notice" />
          {failure === null ? null : (
            <View accessibilityLabel={failure} accessibilityRole="alert">
              {/* E-D14d: the refusal in a red notice box (§7b). */}
              <NoticeRow
                bordered
                danger
                message={failure}
                style={styles.failure}
                testID="cancel-session-failure"
              />
            </View>
          )}
          {/* Redesign (rule 27): the actions end the content, no footer panel. */}
          <View style={bodyScroll.end}>
            <PrimaryButton
              busy={submitting}
              label="Sí, cancelar clase"
              onPress={() => void cancel()}
              testID="cancel-session-confirm"
              tone="error"
            />
          </View>
        </FootScrollView>
      </ReviewColumn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, gap: spacing.smd, paddingVertical: spacing.lg },
  failure: { borderColor: colors.destructivo },
  screen: { paddingHorizontal: spacing.lg },
});

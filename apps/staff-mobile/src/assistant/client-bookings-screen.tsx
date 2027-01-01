import {
  formatListDate,
  getGetAssistantClientOverviewQueryKey,
  getListAssistantClientBookingsQueryKey,
  useListAssistantClientBookings,
  type AssistantClientBookingDto,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  bookingClosure,
  BrandToast,
  dayChipLabel,
  EmptyState,
  ExceptionPill,
  FootScrollView,
  formatCancellationWindow,
  formatTimeRange,
  illustrations,
  isInsideCancellationWindow,
  LoadingState,
  NoticeRow,
  PrimaryButton,
  QueryFailure,
  Screen,
  spacing,
  surfaces,
  Text,
  TextButton,
  useStickyNotice,
  useStudioRules,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { alreadyGone } from "./already-gone";
import { createAssistantApi } from "./assistant-api";
import type { ConfirmedBooking } from "./assistant-session-detail-screen";
import { CancelBookingSheet, type CancelChoice } from "./cancel-booking-sheet";
import { ClientRecordsHeader } from "./client-records-header";
import type { ClientContext } from "./client-overview-screen";

type BookingsNavigation = {
  goBack: () => void;
  setParams: (params: { confirmed?: ConfirmedBooking }) => void;
  navigate: {
    (screen: "BrowseSessions", params: ClientContext): void;
    (screen: "Reschedule", params: ClientContext & { booking: AssistantClientBookingDto }): void;
  };
};

/** The date disc on the left of a v2 booking card (S21). */
function DateDisc({ startsAt }: { startsAt: string }) {
  const civil = boliviaCivilDate(new Date(startsAt));
  const { weekday, day } = dayChipLabel(civil);
  const today = civil === boliviaCivilDate(new Date());
  return (
    <View style={styles.disc}>
      <Text variant="pastilla">
        {today ? "Hoy" : weekday.charAt(0).toUpperCase() + weekday.slice(1)}
      </Text>
      <Text variant="numero-dia">{day}</Text>
    </View>
  );
}

function BookingCard({
  cancellationWindowMinutes,
  closed,
  item,
  onCancel,
  onLeave,
  onReschedule,
}: {
  cancellationWindowMinutes: number | undefined;
  /** Before the studio opens booking there is no class to change to. */
  closed: boolean;
  item: AssistantClientBookingDto;
  onCancel: () => void;
  onLeave: () => void;
  onReschedule: () => void;
}) {
  // Staff usability 3.2 (E-R07): «Cambiar de clase» and «Cancelar» always
  // show. The window is a Studio Setting (BKM-004): until it is known both
  // stay off rather than guess; outside it the server refuses a change of
  // class, so «Cambiar de clase» stays off there.
  const windowKnown = cancellationWindowMinutes !== undefined;
  const insideWindow =
    windowKnown && isInsideCancellationWindow(item.startsAt, new Date(), cancellationWindowMinutes);
  const locked = !item.actionable;
  const line = `${formatTimeRange(item.startsAt, item.endsAt)} · ${item.trainerName} · ${item.branchName}`;
  const id = item.bookingId ?? item.waitlistEntryId ?? item.sessionId;

  return (
    <View style={styles.card} testID={`booking-${id}`}>
      <View style={styles.cardBody}>
        <DateDisc startsAt={item.startsAt} />
        <View style={styles.cardText}>
          <Text variant="titulo-fila">{item.classTypeName}</Text>
          <Text variant="secundario">{line}</Text>
          {item.kind === "waitlist" ? <ExceptionPill>En lista de espera</ExceptionPill> : null}
          {locked ? <Text variant="secundario">Solo en tus sucursales</Text> : null}
        </View>
      </View>
      {/* 344u (E-R07): no line between a class and its actions; they end with the line. */}
      <View style={styles.actions}>
        {item.kind === "waitlist" ? (
          <TextButton
            disabled={locked}
            label="Salir de la lista"
            onPress={onLeave}
            style={styles.action}
          />
        ) : locked ? (
          // E-R07a: a booking at another Branch is not hers to change.
          <TextButton disabled label="Cancelar reserva" onPress={onCancel} style={styles.action} />
        ) : (
          <>
            {closed ? null : (
              <TextButton
                disabled={!insideWindow}
                // Tester OBS18: off outside the window, it says from when it opens.
                disabledReason={
                  windowKnown
                    ? `Cambiar de clase · desde ${formatCancellationWindow(cancellationWindowMinutes)} antes`
                    : undefined
                }
                label="Cambiar de clase"
                onPress={onReschedule}
                style={styles.secondAction}
                testID={`booking-reschedule-${id}`}
                textAlign="right"
              />
            )}
            <TextButton
              disabled={!windowKnown}
              label="Cancelar"
              onPress={onCancel}
              style={styles.action}
              testID={`booking-cancel-${id}`}
            />
          </>
        )}
      </View>
    </View>
  );
}

export function ClientBookingsScreen({
  route,
}: {
  route: { params: ClientContext & { confirmed?: ConfirmedBooking } };
}) {
  const { clientId, clientName, clientPhoto } = route.params;
  const navigation = useNavigation<BookingsNavigation>();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const api = useMemo(() => createAssistantApi(fetcher), [fetcher]);
  const studioRules = useStudioRules(fetcher);
  const closed = bookingClosure(studioRules) !== null;
  const dismissNotice = () => navigation.setParams({ confirmed: undefined });
  const notice = useStickyNotice(route.params.confirmed, dismissNotice);
  const [cancelling, setCancelling] = useState<CancelChoice | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const windowMinutes = studioRules?.cancellationWindowMinutes;
  const [failure, setFailure] = useState<string | null>(null);
  // Walkthrough n.º 29: a cancellation is confirmed like a booking is; a late
  // one spent the class, so it does not say the class went back.
  const [cancelledShown, setCancelledShown] = useState<"returned" | "unsaid" | null>(null);
  const cancelledNotice = useStickyNotice(cancelledShown ?? undefined, () =>
    setCancelledShown(null),
  );
  const upcoming = useListAssistantClientBookings(clientId, {
    fetcher,
    query: { refetchOnMount: "always" },
  });

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: getListAssistantClientBookingsQueryKey(clientId),
      }),
      queryClient.invalidateQueries({
        queryKey: getGetAssistantClientOverviewQueryKey(clientId),
      }),
    ]);

  const confirmCancel = async () => {
    const bookingId = cancelling?.item.bookingId;
    if (cancelling === null || bookingId === undefined) return;
    setFailure(null);
    setCancelledShown(null);
    setCancelBusy(true);
    let failed: { error: unknown } | null = null;
    try {
      // E-R13: inside the window the class is spent, through late-cancellation.
      if (cancelling.late) await api.cancelBookingLate(bookingId);
      else await api.cancelBooking(bookingId);
    } catch (error) {
      failed = { error };
    }
    await refresh();
    setCancelBusy(false);
    setCancelling(null);
    if (failed !== null && !alreadyGone(queryClient, clientId, cancelling.item, failed.error)) {
      setFailure("No pudimos cancelar la reserva. Inténtalo de nuevo.");
      return;
    }
    // «Reserva confirmada» no longer holds once a booking is cancelled,
    // often the one it confirmed (MOB-074).
    dismissNotice();
    // One already gone may have been moved, its class still spent.
    setCancelledShown(cancelling.late || failed !== null ? "unsaid" : "returned");
  };

  const leave = async (item: AssistantClientBookingDto) => {
    if (item.waitlistEntryId === undefined) return;
    setFailure(null);
    setCancelledShown(null);
    try {
      await api.leaveWaitlist(item.waitlistEntryId);
      await refresh();
    } catch (error) {
      await refresh();
      if (alreadyGone(queryClient, clientId, item, error)) return;
      setFailure("No pudimos sacar a la clienta de la lista de espera. Inténtalo de nuevo.");
    }
  };

  const items = upcoming.data?.status === 200 ? upcoming.data.data : [];
  const context = { clientId, clientName, clientPhoto };

  return (
    <Screen style={styles.screen}>
      <ClientRecordsHeader context={context} selected="upcoming" />
      {failure !== null ? (
        // E-R07b: the failure reads in red (§7b).
        <View accessibilityLabel={failure} accessibilityRole="alert">
          <NoticeRow bordered danger message={failure} />
        </View>
      ) : null}
      {upcoming.isPending ? (
        <LoadingState label="Cargando reservas" />
      ) : upcoming.isError || upcoming.data.status !== 200 ? (
        <QueryFailure
          label="No pudimos cargar las reservas."
          onRetry={() => void upcoming.refetch()}
        />
      ) : items.length === 0 ? (
        // STA-035: on a short phone the button scrolls clear of the bar.
        <FootScrollView
          contentContainerStyle={styles.list}
          style={bodyScroll.scroll}
          testID="bookings-empty"
        >
          <EmptyState
            action={
              closed ? undefined : (
                <PrimaryButton
                  label="Reservar una clase"
                  onPress={() => navigation.navigate("BrowseSessions", context)}
                />
              )
            }
            icon="calendar"
            illustration={illustrations.empty}
            title="No tiene reservas próximas"
            variant="plain"
          />
        </FootScrollView>
      ) : (
        <FootScrollView contentContainerStyle={styles.list} style={bodyScroll.scroll}>
          {items.map((item) => (
            <BookingCard
              cancellationWindowMinutes={windowMinutes}
              closed={closed}
              item={item}
              key={item.bookingId ?? item.waitlistEntryId}
              onCancel={() => {
                if (windowMinutes === undefined) return;
                const late = isInsideCancellationWindow(item.startsAt, new Date(), windowMinutes);
                setCancelling({ item, late, windowMinutes });
              }}
              onLeave={() => void leave(item)}
              onReschedule={() => navigation.navigate("Reschedule", { ...context, booking: item })}
            />
          ))}
        </FootScrollView>
      )}
      <CancelBookingSheet
        busy={cancelBusy}
        choice={cancelling}
        clientName={clientName}
        onConfirm={() => void confirmCancel()}
        onDismiss={() => setCancelling(null)}
      />
      {notice !== null ? (
        <BrandToast
          // E-R07: the short date and the start time, «Mat Pilates · vie 27 nov, 18:00».
          note={`${notice.classTypeName} · ${formatListDate(notice.startsAt)}, ${formatTimeRange(notice.startsAt, notice.endsAt).split(" – ")[0]}`}
          onClose={dismissNotice}
          title="Reserva confirmada"
        />
      ) : null}
      {cancelledNotice !== null && notice === null ? (
        <BrandToast
          // E-R08a: outside the window the class goes back; a late one spent it.
          note={cancelledNotice === "returned" ? "La clase volvió a su plan" : undefined}
          onClose={() => setCancelledShown(null)}
          title="Reserva cancelada"
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Tester NEW-F: «Cancelar» keeps its width; only the longer action wraps.
  action: { flexShrink: 0, paddingLeft: spacing.md, paddingRight: 0 },
  actions: { flexDirection: "row", justifyContent: "flex-end" },
  // The actions' 44 pt height gives the space under them.
  card: { ...surfaces.card, gap: spacing.smLg, paddingTop: spacing.mdLg },
  cardBody: { alignItems: "flex-start", flexDirection: "row", gap: spacing.md },
  cardText: { alignItems: "flex-start", flex: 1, gap: spacing.xs },
  // FIX-089: the date stands alone, starting with the line (344u).
  disc: { alignItems: "flex-start", width: 44 },
  list: {
    gap: spacing.smLg,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  screen: { gap: spacing.md, paddingHorizontal: spacing.lg },
  secondAction: { flexShrink: 1, paddingLeft: 0, paddingRight: spacing.md },
});

import {
  cancelBooking,
  getGetCurrentClientHomeQueryKey,
  getGetCurrentClientSubscriptionQueryKey,
  getListUpcomingBookingsQueryKey,
  leaveWaitlist,
  useGetCurrentClientSubscription,
  useListUpcomingBookings,
  type UpcomingBookingDto,
} from "@pilates/api-contracts";
import {
  bookingClosure,
  BrandToast,
  ConfirmationSheet,
  illustrations,
  QueryFailure,
  Screen,
  ScreenHeader,
  SegmentedTabs,
  StateScreen,
  spacing,
  useConnectionLost,
  useLoadFailed,
  usePullToRefresh,
  useRefetchOnFocus,
  useStudioRules,
  useStickyNotice,
  useWideScreen,
  OutlinedButton,
  SectionTitle,
  ClassList,
  FootScrollView,
  TabletColumns,
  useBoliviaDay,
} from "@pilates/mobile-core";

import { useTitleGap } from "../ui/title-gap";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { useRetryCachedHome } from "../home/retry-cached-home";
import { actionFailure } from "./action-failure";
import { alreadyCancelled, bookingRejectionMessage, problemCode } from "./booking-rejection-copy";
import { BookedNotice } from "./booked-notice";
import { BookingRow, CancelBookingFacts } from "./booking-card";
import { BookingsLoading } from "./booking-loading";
import { ClassHistoryTab } from "./class-history-tab";
import { FirstClassCard, useIsFirstBooking } from "./first-class-card";
import { laterInDateOrder } from "./later-bookings";
import { NextBookingHero } from "./next-booking-hero";
import { nextBookedClass } from "./next-class-hero";
import type { ConfirmedBooking } from "./session-detail-screen";
import { bookedSubscription, holdsPaidPlan, isGuestPass } from "./booked-subscription";
import { bookingList, type BookingListParams } from "./booking-list";
import { BookingsStrips } from "./bookings-strips";
import { CancelledNotice } from "./cancelled-notice";
import { insideWindowNow } from "./inside-window-now";
import { goneFromList, holdsSession, stillListed, type Unanswered } from "./unanswered";

type BookingsTab = "history" | "upcoming";

type BookingsNavigation = {
  navigate: {
    (screen: "ClassHistory"): void;
    (screen: "Booking", params: BookingListParams): void;
    (screen: "Reschedule", params: { booking: UpcomingBookingDto }): void;
    (screen: "ProfileTab", params: { screen: "StudioRules"; initial: false }): void;
    (screen: "SessionDetail", params: { sessionId: string; lateCancel?: boolean }): void;
  };
  setParams: (params: { confirmed?: ConfirmedBooking; tab?: BookingsTab }) => void;
};

export function BookingsScreen({
  route,
}: {
  route: { params?: { confirmed?: ConfirmedBooking; tab?: BookingsTab } };
}) {
  const titleGap = useTitleGap();
  const navigation = useNavigation<BookingsNavigation>();
  const wide = useWideScreen();
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const dismissConfirmed = () => navigation.setParams({ confirmed: undefined });
  const confirmed = useStickyNotice(route.params?.confirmed, dismissConfirmed);
  const tab = route.params?.tab ?? "upcoming";
  const [cancelling, setCancelling] = useState<UpcomingBookingDto | null>(null);
  const [leaving, setLeaving] = useState<UpcomingBookingDto | null>(null);
  const [cancelInFlight, setCancelInFlight] = useState(false);
  const cancelStarted = useRef(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [unanswered, setUnanswered] = useState<Unanswered | null>(null);
  // V02-08: the class whose waitlist place turned out to be hers already.
  const [placeIn, setPlaceIn] = useState<string | null>(null);
  // Walkthrough n.º 29: a cancellation is confirmed like a booking is.
  // FIX-019: with the Subscription the cancelled Booking had consumed.
  const [cancelled, setCancelled] = useState<
    { returned: boolean; subscriptionId?: string } | undefined
  >();
  const cancelledNotice = useStickyNotice(cancelled, () => setCancelled(undefined));
  // FIX-090: leaving the waitlist is confirmed afterwards, like a cancel.
  const [leftShown, setLeftShown] = useState(false);
  const leftNotice = useStickyNotice(leftShown ? true : undefined, () => setLeftShown(false));
  const upcoming = useListUpcomingBookings({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const subscription = useGetCurrentClientSubscription({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const studioRules = useStudioRules(fetcher);
  const closed = bookingClosure(studioRules) !== null;
  const queryKeys = [
    getListUpcomingBookingsQueryKey(),
    getGetCurrentClientSubscriptionQueryKey(),
    getGetCurrentClientHomeQueryKey(),
  ];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const connectionLost = useConnectionLost();
  const loadFailed = useLoadFailed(upcoming);
  // Without the error there is no «Reintentar»: ask again until the server answers.
  useRetryCachedHome(connectionLost && !loadFailed, queryKeys);

  const refresh = () =>
    Promise.all(queryKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));

  const lateNow = (item: UpcomingBookingDto) =>
    insideWindowNow(item, studioRules?.cancellationWindowMinutes);
  // AFT-017a (owner, 2026-12-16): past the deadline the class opens with its
  // late-cancel sheet up, so «Cancelar reserva» is one tap away, not two.
  const openLateCancel = (item: UpcomingBookingDto) =>
    navigation.navigate("SessionDetail", { sessionId: item.sessionId, lateCancel: true });

  const confirmCancel = async () => {
    if (
      cancelStarted.current ||
      cancelInFlight ||
      cancelling === null ||
      cancelling.bookingId === undefined
    ) {
      return;
    }
    if (lateNow(cancelling)) {
      setCancelling(null);
      openLateCancel(cancelling);
      return;
    }
    // «Reserva confirmada · Te quedan N clases» no longer holds once a
    // Booking is cancelled, often the one it confirmed (MOB-074).
    dismissConfirmed();
    cancelStarted.current = true;
    setCancelInFlight(true);
    setFailure(null);
    setUnanswered(null);
    setPlaceIn(null);
    setCancelled(undefined);
    let accepted: "now" | "before" | null = null;
    let lostAnswer = false;
    try {
      const response = await cancelBooking(cancelling.bookingId, undefined, fetcher);
      if (response.status === 204 || alreadyCancelled(problemCode(response.data))) {
        accepted = response.status === 204 ? "now" : "before";
      } else {
        setFailure(
          bookingRejectionMessage(problemCode(response.data)) ??
            "No pudimos cancelar la reserva. Inténtalo de nuevo.",
        );
      }
    } catch (error) {
      setUnanswered({
        item: cancelling,
        message: actionFailure("No pudimos cancelar la reserva.", error),
      });
      lostAnswer = true;
    } finally {
      cancelStarted.current = false;
      setCancelInFlight(false);
      setCancelling(null);
      await refresh();
      if (lostAnswer && goneFromList(queryClient, cancelling)) accepted = "before";
      // After the refresh, so the toast's count is the one the cancel left.
      if (accepted !== null) {
        setCancelled({
          returned: accepted === "now",
          subscriptionId: cancelling.subscriptionId,
        });
      }
    }
  };

  const leave = async (item: UpcomingBookingDto) => {
    if (item.waitlistEntryId === undefined) return;
    setFailure(null);
    setUnanswered(null);
    setPlaceIn(null);
    setCancelled(undefined);
    setLeftShown(false);
    let lostAnswer = false;
    try {
      const response = await leaveWaitlist(item.waitlistEntryId, undefined, fetcher);
      if (response.status === 204) {
        setLeftShown(true);
      } else if (problemCode(response.data) === "waitlist_entry_not_active") {
        // The entry is closed: the list, read again below, shows what she has.
        setPlaceIn(item.sessionId);
      } else {
        setFailure("No pudimos sacarte de la lista de espera. Inténtalo de nuevo.");
      }
    } catch (error) {
      setUnanswered({
        item,
        message: actionFailure("No pudimos sacarte de la lista de espera.", error),
      });
      lostAnswer = true;
    } finally {
      await refresh();
      // Gone from the waitlist: she left it, or the place is hers.
      if (lostAnswer && goneFromList(queryClient, item)) {
        if (holdsSession(queryClient, item.sessionId)) setPlaceIn(item.sessionId);
        else setLeftShown(true);
      }
    }
  };

  const view = subscription.data?.status === 200 ? subscription.data.data : null;
  const items = upcoming.data?.status === 200 ? upcoming.data.data : [];
  // A later read may be the one that shows it landed.
  const lost =
    unanswered !== null && stillListed(items, unanswered.item) ? unanswered.message : null;
  // The toasts speak of the Subscription the Booking consumed (FIX-019).
  const booked = bookedSubscription(view, confirmed?.subscriptionId);
  const freed = bookedSubscription(view, cancelledNotice?.subscriptionId);
  const holdsPlace = items.some((item) => item.kind === "booking" && item.sessionId === placeIn);
  // ClaseE (FIX-089): the first booked class tops the list as the hero.
  const next = nextBookedClass(items);
  const nextIsFirst = useIsFirstBooking(next?.bookingId);
  const openGuide = () =>
    navigation.navigate("ProfileTab", { screen: "StudioRules", initial: false });
  const today = useBoliviaDay();
  // AFT-016: a guest class returns to no plan; until her plan is read, no line.
  const paidPlanFor = (item: UpcomingBookingDto) => {
    if (view === null) return undefined;
    const consumed = bookedSubscription(view, item.subscriptionId);
    return consumed === null ? holdsPaidPlan(view) : !isGuestPass(consumed);
  };
  const cardProps = (item: UpcomingBookingDto) => ({
    cancellationWindowMinutes: studioRules?.cancellationWindowMinutes,
    closed,
    item,
    onCancel: () => (lateNow(item) ? openLateCancel(item) : setCancelling(item)),
    onLeave: () => setLeaving(item),
    // M13: a late cancellation is confirmed on the class detail (C04z2).
    onOpen: () => openLateCancel(item),
    onReschedule: () => navigation.navigate("Reschedule", { booking: item }),
  });

  const tabs = (
    <SegmentedTabs
      accessibilityLabel="Reservas"
      onSelect={(key) => navigation.setParams({ tab: key })}
      options={[
        { key: "upcoming", label: "Próximas", testID: "bookings-tab-upcoming" },
        { key: "history", label: "Historial", testID: "bookings-tab-history" },
      ]}
      selected={tab}
    />
  );

  // C05l2: bookings and waitlist places are rows of one list, by date.
  const later = laterInDateOrder(items, next);
  // On a tablet the lists stand inside the columns' own scroll, which reaches the foot.
  const ListScroll = wide ? ScrollView : FootScrollView;
  const upcomingView = loadFailed ? (
    <QueryFailure label="No pudimos cargar tus reservas." onRetry={() => void upcoming.refetch()} />
  ) : upcoming.isPending ? (
    <BookingsLoading />
  ) : items.length === 0 ? (
    <ListScroll
      contentContainerStyle={styles.empty}
      refreshControl={refreshControl}
      showsVerticalScrollIndicator={false}
    >
      {/* Audit (C05e): the board's side drawing, not a small icon. */}
      <StateScreen
        illustration={illustrations.empty}
        primaryAction={
          closed
            ? undefined
            : {
                label: "Reservar una clase",
                onPress: () => navigation.navigate("Booking", bookingList()),
              }
        }
        title="Aún no tienes reservas"
      />
    </ListScroll>
  ) : (
    <ListScroll
      contentContainerStyle={[styles.list, wide && styles.wideList]}
      refreshControl={refreshControl}
      showsVerticalScrollIndicator={false}
      testID="bookings-scroll"
    >
      {next === undefined ? null : (
        <NextBookingHero {...cardProps(next)} paidPlan={paidPlanFor(next)} today={today} />
      )}
      {nextIsFirst ? <FirstClassCard onOpenGuide={openGuide} /> : null}
      {/* Redesign C05 (decision 6, C05l2): «Después» over the following
          bookings and waitlist places, one list in date order. */}
      {/* C05l: with only waitlist places there is no next booking, and the
          list stands without «Después». */}
      {later.length === 0 || next === undefined ? null : (
        <SectionTitle gap={0}>Después</SectionTitle>
      )}
      {later.length === 0 ? null : (
        <ClassList testID="bookings-later">
          {later.map((item) => (
            <BookingRow
              cancellationWindowMinutes={studioRules?.cancellationWindowMinutes}
              closed={closed}
              item={item}
              key={item.bookingId ?? item.waitlistEntryId}
              onLeave={() => setLeaving(item)}
              onOpen={() => navigation.navigate("SessionDetail", { sessionId: item.sessionId })}
              onReschedule={() => navigation.navigate("Reschedule", { booking: item })}
              today={today}
            />
          ))}
        </ClassList>
      )}
      {/* Redesign C05 (decision 6): one more class from the end of the list. */}
      {closed ? null : (
        <OutlinedButton
          label="Reservar otra clase"
          onPress={() => navigation.navigate("Booking", bookingList())}
          testID="bookings-book-another"
        />
      )}
    </ListScroll>
  );
  return (
    <Screen style={titleGap}>
      {/* C05: the Próximas and Historial tabs ride in the band; on a tablet
          they sit at the end of the title's row, 340 pt wide (05T, 07T). */}
      <ScreenHeader testID="bookings-header" title="Mis reservas">
        {wide ? null : tabs}
      </ScreenHeader>
      <BookingsStrips failure={failure ?? lost} holdsPlace={holdsPlace} />
      {/* Redesign 05T (decision 6): on a tablet Próximas and Historial stand
          side by side, without the selector. */}
      {wide ? (
        // Review: the two columns scroll together, so a long list stays reachable.
        <FootScrollView contentContainerStyle={styles.wideColumns} testID="bookings-columns">
          <TabletColumns
            stackGap={spacing.md}
            left={
              <>
                <SectionTitle gap={0}>Próximas</SectionTitle>
                {upcomingView}
              </>
            }
            right={
              <>
                <SectionTitle gap={0}>Historial</SectionTitle>
                <ClassHistoryTab onSeeAll={() => navigation.navigate("ClassHistory")} />
              </>
            }
          />
        </FootScrollView>
      ) : tab === "history" ? (
        <ClassHistoryTab />
      ) : (
        upcomingView
      )}
      <ConfirmationSheet
        // E12 (C05c2): busy while the cancellation is sent, the X locked.
        busy={cancelInFlight}
        confirmLabel="Sí, cancelar reserva"
        confirmTestID="booking-cancel-confirm"
        onConfirm={() => {
          if (cancelInFlight) return;
          void confirmCancel();
        }}
        onDismiss={() => setCancelling(null)}
        testID="booking-cancel-sheet"
        title="¿Cancelar esta reserva?"
        visible={cancelling !== null}
      >
        {cancelling !== null ? <CancelBookingFacts booking={cancelling} view={view} /> : null}
      </ConfirmationSheet>
      <ConfirmationSheet
        confirmLabel="Sí, salir de la lista"
        confirmTestID="booking-leave-confirm"
        onConfirm={() => {
          const entry = leaving;
          setLeaving(null);
          if (entry !== null) void leave(entry);
        }}
        onDismiss={() => setLeaving(null)}
        testID="booking-leave-sheet"
        title="¿Salir de la lista de espera?"
        visible={leaving !== null}
      />
      <BookedNotice
        booked={booked}
        confirmed={confirmed}
        onClose={dismissConfirmed}
        onOpenGuide={openGuide}
      />
      {cancelledNotice !== null && confirmed === null ? (
        <CancelledNotice
          onClose={() => setCancelled(undefined)}
          returned={cancelledNotice.returned}
          returnedTo={freed}
        />
      ) : null}
      {leftNotice !== null && confirmed === null && cancelledNotice === null ? (
        <BrandToast onClose={() => setLeftShown(false)} title="Saliste de la lista de espera" />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  wideColumns: { paddingBottom: spacing.xxl },
  empty: { flexGrow: 1, paddingBottom: spacing.xxl },
  list: { gap: spacing.md, paddingBottom: spacing.xxl },
  wideList: { gap: spacing.md },
});

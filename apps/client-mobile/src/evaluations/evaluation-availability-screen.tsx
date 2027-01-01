import {
  getGetCurrentClientSubscriptionQueryKey,
  getListEvaluationSlotsQueryKey,
  getListEvaluationsQueryKey,
  useGetCurrentClientSubscription,
  useListEvaluations,
  useListEvaluationSlots,
  type ClientEvaluationDto,
  type EvaluationSlotDto,
} from "@pilates/api-contracts";
import {
  BrandToast,
  ConfirmationSheet,
  NoticeRow,
  QueryFailure,
  Screen,
  ScreenTopBar,
  SectionTitle,
  SheetFact,
  spacing,
  TabletColumns,
  usePullToRefresh,
  useRefetchOnFocus,
  useStickyNotice,
  useWideScreen,
  FootScrollView,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useBackLabel } from "../ui/back-label";
import { useTitleGap } from "../ui/title-gap";
import { useAndroidBack } from "../ui/use-android-back";
import { useClientFetcher } from "../client-fetcher";
import { PastEvaluations } from "./evaluation-card";
import { evaluationDayAndTime, evaluationHistoryLabel } from "./evaluation-format";
import { planOfferLine } from "./evaluation-offer-copy";
import { EvaluationReceiptSheet } from "./evaluation-receipt-sheet";
import { EvaluationBookingSection } from "./evaluation-booking-section";
import { EvaluationLoading } from "./evaluation-loading";
import { OfferCard } from "./evaluation-screen-parts";
import { hasSoleNutritionist, openDays, SoleNutritionist } from "./evaluation-slot-picker";
import { NoPlanNotice, NoPlanSheet } from "./evaluation-no-plan";
import { NextEvaluationCard } from "./next-evaluation-card";
import { RescheduleConfirmSheet } from "./reschedule-confirm-sheet";
import { rescheduleClosedMessage } from "./reschedule-evaluation";
import { useEvaluationCommands } from "./use-evaluation-commands";
import { useEvaluationWindow } from "./evaluation-window";

type Notice = { evaluation: ClientEvaluationDto; moved?: boolean };

type EvaluationNavigation = {
  goBack: () => void;
  navigate: {
    (screen: "Plans"): void;
    (screen: "BookEvaluation", params: { slot: EvaluationSlotDto }): void;
  };
  setParams: (params: { confirmed?: ClientEvaluationDto }) => void;
};

const toastTitle = (notice: Notice) =>
  notice.moved === true
    ? "Evaluación cambiada"
    : notice.evaluation.included
      ? "Evaluación confirmada"
      : "Comprobante enviado";

/**
 * C13, walkthrough finding 70 (follow-up 264, option A): one «Evaluación
 * nutricional» with the next Evaluation and its actions on top, the slots
 * to book (or to move it to) below, and «Anteriores» at the foot. Since C5
 * pick C the appointment is the 600 hero with its actions inside,
 * and «¿Otra evaluación?» offers the next three slots before the calendar.
 */
export function EvaluationAvailabilityScreen({
  route,
}: {
  route?: { params?: { confirmed?: ClientEvaluationDto } };
}) {
  const titleGap = useTitleGap();
  const navigation = useNavigation<EvaluationNavigation>();
  const wide = useWideScreen();
  const fetcher = useClientFetcher();
  const cancelWindow = useEvaluationWindow(fetcher);
  const commands = useEvaluationCommands(fetcher, cancelWindow);
  const queryOptions = { fetcher, query: { refetchOnMount: "always" } } as const;
  const subscription = useGetCurrentClientSubscription(queryOptions);
  const slots = useListEvaluationSlots(undefined, queryOptions);
  const upcoming = useListEvaluations({ scope: "upcoming" }, queryOptions);
  const past = useListEvaluations({ scope: "past" }, queryOptions);
  // She stays on this screen and comes back to it: a pull or a return also
  // refreshes the turnos and her Plan, not only her Evaluations.
  const queryKeys = [
    getListEvaluationsQueryKey(),
    getListEvaluationSlotsQueryKey(),
    getGetCurrentClientSubscriptionQueryKey(),
  ];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const [moving, setMoving] = useState<ClientEvaluationDto | null>(null);
  // The turno she picked and the one she is leaving, kept apart from the list
  // that refreshes under the sheet once the move lands.
  const [target, setTarget] = useState<{ slot: EvaluationSlotDto; from: string } | null>(null);
  const [cancelling, setCancelling] = useState<ClientEvaluationDto | null>(null);
  const [receiptFor, setReceiptFor] = useState<ClientEvaluationDto | null>(null);
  const [movedNotice, setMovedNotice] = useState<Notice | null>(null);
  const [noPlanSheet, setNoPlanSheet] = useState(false);
  const dismissConfirmed = () => navigation.setParams({ confirmed: undefined });
  const confirmed = useStickyNotice(route?.params?.confirmed, dismissConfirmed);
  const notice: Notice | null =
    movedNotice ?? (confirmed === null ? null : { evaluation: confirmed });

  const backLabel = useBackLabel();
  const stopMoving = useCallback(() => setMoving(null), []);
  useAndroidBack(moving !== null, stopMoving);
  const header = (
    <ScreenTopBar
      backLabel={backLabel}
      fullBleed
      // C13v (round 2): with no body «Volver», the back leaves the move first.
      onBack={() => (moving === null ? navigation.goBack() : setMoving(null))}
      title="Evaluación nutricional"
    />
  );

  if (subscription.isPending || slots.isPending || upcoming.isPending) {
    return (
      <Screen style={titleGap}>
        {header}
        <EvaluationLoading />
      </Screen>
    );
  }

  // A turnos failure only empties the booking section: her booked ones stay.
  const availability = slots.data?.status === 200 ? slots.data.data : null;
  if (upcoming.isError || upcoming.data.status !== 200) {
    return (
      <Screen style={titleGap}>
        {header}
        <QueryFailure
          label="No pudimos cargar tus evaluaciones."
          onRetry={() => void upcoming.refetch()}
        />
      </Screen>
    );
  }

  const items = upcoming.data.data.items.map((evaluation) =>
    commands.sentReceiptSince(evaluation.id, upcoming.dataUpdatedAt)
      ? { ...evaluation, receiptAttached: true, receiptUploadable: false }
      : { ...evaluation, receiptAttached: evaluation.receiptAttached === true },
  );
  const pastItems = past.data?.status === 200 ? past.data.data.items : [];
  const status = subscription.data?.status === 200 ? subscription.data.data.status : "none";
  // The server says whether a Plan in force lets her book one (a Guest Pass
  // or a spent Plan does not; Courtesy Access does). An older API leaves it
  // out, and her Plan card decides as before.
  const covered = availability?.planCoversEvaluation;
  const hasPlan = covered ?? (status === "active" || status === "expiring_soon");
  // Audit 1.7.0, cause A: with neither read she may well have a Plan.
  const planUnread = covered === undefined && subscription.data?.status !== 200;
  const movingNow = moving === null ? null : (items.find((item) => item.id === moving.id) ?? null);

  // Walkthrough finding 97: a paid Evaluation whose slot the studio released
  // still holds her payment. Until she picks its new time through Elegir
  // turno, the screen offers no other Evaluation to pay for.
  const awaitingNewSlot =
    movingNow === null && items.some((evaluation) => evaluation.slotReleased === true);
  const days =
    availability === null
      ? []
      : openDays(availability, movingNow?.slotId, hasPlan && movingNow === null);
  const offer = availability === null ? null : planOfferLine(availability, hasPlan);
  // C13b2 (follow-up 294 §2): without a Plan a time opens the sheet, never a booking.
  const pick = (slot: EvaluationSlotDto) =>
    movingNow !== null
      ? setTarget({ slot, from: movingNow.startsAt })
      : hasPlan
        ? navigation.navigate("BookEvaluation", { slot })
        : setNoPlanSheet(true);
  const commandFailure = commands.failureOver(upcoming.data.data.items);
  const failure =
    // C13e2, C13v2–C13v5: the kit's white Destructivo aviso strip.
    commandFailure === null ? null : (
      <NoticeRow danger message={commandFailure} testID="evaluation-failure" />
    );
  // 13T: with nothing booked, a tablet sets her offer and the Nutritionist
  // in a 300 pt column beside the turnos.
  const nutritionistApart =
    wide && items.length === 0 && movingNow === null && hasSoleNutritionist(days);
  // C13b: without a Plan, the notice stands where the Plan's offer would.
  const offerCard =
    items.length > 0 || planUnread ? null : !hasPlan ? (
      <NoPlanNotice onPlans={() => navigation.navigate("Plans")} />
    ) : offer !== null ? (
      <OfferCard offer={offer} />
    ) : null;
  // C13v, C13v2: the window under the turnos; not for a released turno
  // (C13g2) nor beside a refusal that already names it (C13v3).
  const moveNote =
    cancelWindow === null ||
    movingNow?.slotReleased === true ||
    commandFailure === rescheduleClosedMessage(cancelWindow)
      ? null
      : `Puedes cambiarla hasta ${cancelWindow} antes.`;
  const booking = awaitingNewSlot ? null : (
    <EvaluationBookingSection
      availability={availability}
      booked={items.length > 0}
      days={days}
      failure={failure}
      hasPlan={hasPlan}
      moveNote={moveNote}
      moving={movingNow}
      nutritionistApart={nutritionistApart}
      offer={offer}
      onPick={pick}
      onPlans={() => navigation.navigate("Plans")}
      onRetry={() => {
        void slots.refetch();
        if (subscription.isError) void subscription.refetch();
      }}
    />
  );
  const history =
    pastItems.length > 0 ? (
      <View>
        <SectionTitle>Anteriores</SectionTitle>
        <PastEvaluations evaluations={pastItems} label={evaluationHistoryLabel} />
      </View>
    ) : null;
  const confirmMove = async () => {
    if (movingNow === null || target === null) return;
    const moved = await commands.move(movingNow, target.slot);
    setTarget(null);
    if (moved === null) return;
    setMoving(null);
    setMovedNotice({ evaluation: moved, moved: true });
  };

  return (
    <Screen style={titleGap}>
      {header}
      <FootScrollView
        contentContainerStyle={styles.content}
        refreshControl={refreshControl}
        testID="evaluation-scroll"
      >
        {items.length > 0 ? (
          // 15T: her appointments beside the turnos and «Anteriores».
          <TabletColumns
            stackGap={spacing.md}
            left={
              <>
                {movingNow === null ? failure : null}
                <View>
                  {/* One appointment names itself in its block («Tu evaluación»). */}
                  {items.length > 1 ? <SectionTitle>Tus próximas evaluaciones</SectionTitle> : null}
                  <View style={styles.cards}>
                    {items.map((evaluation, index) => (
                      <NextEvaluationCard
                        cancelWindow={cancelWindow}
                        evaluation={evaluation}
                        key={evaluation.id}
                        moving={movingNow !== null}
                        onAttachReceipt={() => setReceiptFor(evaluation)}
                        onCancel={() => setCancelling(evaluation)}
                        onMove={() => {
                          // The toast would sit over the turnos she now has to tap.
                          setMovedNotice(null);
                          dismissConfirmed();
                          commands.clearFailure();
                          setMoving(evaluation);
                        }}
                        secondary={index > 0}
                        uploading={commands.uploadingId === evaluation.id}
                      />
                    ))}
                  </View>
                </View>
              </>
            }
            right={
              <>
                {booking}
                {history}
              </>
            }
          />
        ) : offerCard === null && !nutritionistApart ? (
          <>
            {failure}
            {booking}
            {history}
          </>
        ) : (
          <TabletColumns
            stackGap={spacing.md}
            left={
              <>
                {offerCard}
                {nutritionistApart ? <SoleNutritionist days={days} /> : null}
              </>
            }
            leftWidth={300}
            right={
              <>
                {failure}
                {booking}
                {history}
              </>
            }
          />
        )}
      </FootScrollView>
      <NoPlanSheet
        onDismiss={() => setNoPlanSheet(false)}
        onPlans={() => {
          setNoPlanSheet(false);
          navigation.navigate("Plans");
        }}
        visible={noPlanSheet}
      />
      <RescheduleConfirmSheet
        busy={commands.movingBusy}
        currentStartsAt={target?.from}
        onConfirm={() => void confirmMove()}
        onDismiss={() => setTarget(null)}
        target={target?.slot ?? null}
      />
      <EvaluationReceiptSheet
        evaluation={receiptFor}
        fetcher={fetcher}
        onAttach={() => {
          if (receiptFor === null) return;
          const evaluation = receiptFor;
          void commands.attachReceipt(evaluation).then((outcome) => {
            // A closed picker or a busy upload leaves the sheet as it is.
            if (outcome === "skipped") return;
            // Closes only this Evaluation's sheet: another may be open by now.
            setReceiptFor((current) => (current?.id === evaluation.id ? null : current));
          });
        }}
        onClose={() => setReceiptFor(null)}
        uploading={commands.uploadingId !== null}
      />
      <ConfirmationSheet
        confirmLabel="Sí, cancelar evaluación"
        onConfirm={() => {
          if (cancelling === null) return;
          const evaluation = cancelling;
          setCancelling(null);
          // Audit 5-04: «Evaluación cambiada» would read as if it still stood.
          setMovedNotice(null);
          dismissConfirmed();
          void commands.cancel(evaluation);
        }}
        onDismiss={() => setCancelling(null)}
        testID="cancel-evaluation-sheet"
        title="¿Cancelar esta evaluación?"
        visible={cancelling !== null}
      >
        {cancelling !== null ? (
          // Rule R13: the same rows as a class's cancellation (C05c).
          <View style={styles.facts} testID="cancel-evaluation-facts">
            <SheetFact
              icon="calendar"
              note={`${cancelling.nutritionistName} · ${cancelling.branchName} · ${cancelling.durationMinutes} min`}
              text={`Evaluación nutricional · ${evaluationDayAndTime(cancelling.startsAt)}`}
            />
            <SheetFact icon="undo" text="Podrás reservar otra" />
          </View>
        ) : null}
      </ConfirmationSheet>
      {notice !== null ? (
        // C13t–C13t3 (round 2): the title alone, no date line.
        <BrandToast
          onClose={() => {
            setMovedNotice(null);
            dismissConfirmed();
          }}
          title={toastTitle(notice)}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cards: { gap: spacing.smLg },
  content: { gap: spacing.smLg, paddingBottom: spacing.xxl },
  facts: { gap: spacing.smLg },
});

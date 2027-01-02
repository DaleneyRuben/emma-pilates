import {
  formatDateTime,
  formatListDate,
  getGetAssistantClientOverviewQueryKey,
  getGetClientEmailDeliveryQueryKey,
  getGetClientInvitationQueryKey,
  getListClientHealthPausesQueryKey,
  useGetAssistantClientOverview,
} from "@pilates/api-contracts";
import {
  bookingClosure,
  bookingWindowDays,
  noOpeningDate,
  ClientFace,
  FootScrollView,
  LoadingState,
  NoticeRow,
  planToStart,
  PrimaryButton,
  QueryFailure,
  Screen,
  ScreenHeader,
  scrollToTop,
  spacing,
  Text,
  OutlinedButton,
  BrandToast,
  usePullToRefresh,
  useRefetchOnFocus,
  useStickyNotice,
  useStudioRules,
  useTransientNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useEffect, useMemo, useRef, useState } from "react";
import { type ScrollView, StyleSheet, View } from "react-native";

import { ClientContactActions, ClientContactsCard } from "../coordinator/client-contact-blocks";
import { useContactLogging } from "../coordinator/contact-logging";
import { useStaffFetcher } from "../staff-fetcher";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { useStaffRole } from "../staff-role";
import { BackBar } from "../ui/back-bar";
import { PlainRow } from "../ui/plain-rows";
import { useInClientPanel } from "./assistant-workspace";
import { canBookFor, canBookNow, planBackOn, planOpensOn } from "./bookable-classes";
import { ClientBouncedEmail } from "./client-bounced-email";
import { ClientFreezeRow, useClientPauses } from "./client-freeze-row";
import { ClientPlanCard } from "./client-plan-card";
import { noPlanSaleLine } from "./plan-sale-line";
import { StateCard } from "./state-card";
import { PendingInvitationCard } from "./pending-invitation-card";
import { contactLines } from "./assistant-format";
import { ClientSalesCard } from "./client-sales-card";

/** Whose behalf the Assistant acts on, carried from her file to each step. */
export type ClientContext = {
  clientId: string;
  clientName: string;
  clientPhoto: { imageAssetId: string } | null;
};

type OverviewNavigation = {
  goBack: () => void;
  popToTop: () => void;
  navigate: {
    (screen: "BrowseSessions", params: ClientContext): void;
    (screen: "SelectPlan", params: ClientContext): void;
    (screen: "ClientBookings", params: ClientContext): void;
    (screen: "ClientHistory", params: ClientContext): void;
    (screen: "HealthPause", params: ClientContext): void;
    (screen: "HealthPauseDetail", params: ClientContext & { pauseId: string }): void;
  };
  setParams: (params: { pauseNotice: undefined }) => void;
};

/** S06, the Client's file (v2, walkthrough 17). */
export function ClientOverviewScreen({
  route,
}: {
  route: {
    params: {
      clientId: string;
      pauseNotice?: string;
      /** Set each time a pause of hers is saved: the file is shown from its top. */
      pauseSavedAt?: number;
      reopened?: boolean;
    };
  };
}) {
  const { clientId, pauseNotice, pauseSavedAt, reopened = false } = route.params;
  const navigation = useNavigation<OverviewNavigation>();
  const fetcher = useStaffFetcher();
  // Redesign round 2 (decision 1.5): the Coordinator sells too, from rows under
  // her contact block (E-C14); she follows up the invitations of the Clients
  // she registers (FIX-040).
  const coordinator = useStaffRole() === "coordinator";
  // ST-CONTACTS: the contact sheet and its notices sit over the tab bar.
  const logging = useContactLogging();
  const [reported, setReported] = useState<string | undefined>(undefined);
  const reportedToast = useTransientNotice(reported, 4000, () => setReported(undefined));
  const overview = useGetAssistantClientOverview(clientId, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  // Owner, iPad on 1.3.0: a payment approved from another phone must show
  // here on a pull or on coming back, as on the other Staff screens.
  const refreshKeys = useMemo(
    () => [
      getGetAssistantClientOverviewQueryKey(clientId),
      getGetClientInvitationQueryKey(clientId),
      getGetClientEmailDeliveryQueryKey(clientId),
      getListClientHealthPausesQueryKey(clientId),
    ],
    [clientId],
  );
  useRefetchOnFocus(refreshKeys);
  const refreshControl = usePullToRefresh(refreshKeys);

  const studioRules = useStudioRules(fetcher);
  const pauses = useClientPauses(
    clientId,
    overview.data?.status === 200 ? overview.data.data.subscription : undefined,
  );
  // E-C20: «Le avisamos a Andrea.», carried back by the step that saved it.
  const forgetPause = () => navigation.setParams({ pauseNotice: undefined });
  const pauseToast = useStickyNotice(pauseNotice, forgetPause);

  // E-C20: «En pausa» stands at the top of the file, which kept its place below.
  const scroller = useRef<ScrollView>(null);
  useEffect(() => {
    if (pauseSavedAt !== undefined) scrollToTop(scroller.current, { animated: false });
  }, [pauseSavedAt]);

  // Beside the search on a tablet there is nowhere to go back to.
  const inPanel = useInClientPanel();
  const back = inPanel ? null : <BackBar back="Clientas" onBack={() => navigation.goBack()} />;

  if (overview.isPending) {
    return (
      <Screen style={[styles.screen, styles.gapped]}>
        {back}
        <LoadingState label="Cargando clienta" />
      </Screen>
    );
  }
  if (overview.isError || overview.data.status !== 200) {
    return (
      <Screen style={[styles.screen, styles.gapped]}>
        {back}
        <QueryFailure
          label="No pudimos cargar a la clienta."
          onRetry={() => void overview.refetch()}
        />
      </Screen>
    );
  }

  const data = overview.data.data;
  const { client } = data;
  const context: ClientContext = {
    clientId: client.id,
    clientName: client.name,
    clientPhoto: client.photo,
  };
  const active =
    data.subscription.status === "active" || data.subscription.status === "expiring_soon";
  const subscription = data.subscription.subscription ?? null;
  // Boards E1-ficha: until the first class of a Plan that starts later enters
  // the booking window, her file says from which day she can book.
  const ahead = planToStart(data.subscription);
  const opensOn = planOpensOn(data.subscription, bookingWindowDays(studioRules), new Date());
  // A pause's row already says to reception when she is back (audit 2-26).
  const backOn = planBackOn(data.subscription);
  const opensNote = backOn === null ? opensOn : pauses.manages ? backOn : null;
  // Owner, 2026-12-23: nobody books for her before the studio opens booking.
  const closed = bookingClosure(studioRules) !== null;
  const canBook = canBookNow(data.subscription, bookingWindowDays(studioRules)) && !closed;
  const opensLine = closed
    ? canBookFor(data.subscription)
      ? "Todavía no puede reservar."
      : null
    : opensNote === null
      ? null
      : `Puede reservar desde el ${formatListDate(opensNote)}.`;
  // The API's subscription_not_expired rule: a queued Plan blocks a new one
  // (BKM-006), so the cash action is only offered when she can buy (UX-003).
  const futurePlan = data.subscription.nextSubscription ?? null;
  // Nor while a QR payment waits for administration (audit 5-02, decision P23).
  const inReview = data.pendingPayment ?? null;
  const mayBuy = futurePlan === null && inReview === null;
  // Owner, 2026-12-26: without an opening date nobody sells a Plan.
  const noSale = mayBuy && noOpeningDate(studioRules);
  const canBuy = mayBuy && !noSale;
  const pending = client.accountStatus === "pending";
  const cash = {
    label: "Registrar pago",
    onPress: () => navigation.navigate("SelectPlan", context),
    testID: "client-overview-cash-payment",
  };
  const contactTarget = { clientId: client.id, name: client.name, phone: client.phone ?? null };
  // E-C10b: with no plan the Coordinator's solid action is «Registrar pago».
  const noPlanSale = coordinator && subscription === null && canBuy;
  const book = {
    label: "Reservar clase",
    onPress: () => navigation.navigate("BrowseSessions", context),
    testID: "client-overview-book",
  };

  const pair = !coordinator && subscription !== null && (canBook || canBuy);

  return (
    <Screen style={styles.screen}>
      {/* E-C08: her face, name and contact sit in the band, which stays put. */}
      <ScreenHeader
        backLabel={inPanel ? undefined : "Clientas"}
        onBack={inPanel ? undefined : () => navigation.goBack()}
        testID="back-bar-block"
      >
        <View style={styles.identity}>
          <ClientFace fetcher={fetcher} name={client.name} photo={client.photo} size={56} />
          <View style={styles.identityBody}>
            <Text
              accessibilityLabel={client.name}
              accessibilityRole="header"
              variant="titulo-pagina"
            >
              {client.name}
            </Text>
            <View style={styles.contactBox} testID="client-contact">
              {/* Audit E2 (E35): with no phone stored it says so. STA-026: the
                  email goes whole on its own line. */}
              {(client.phone ?? "").trim() === "" ? (
                <Text variant="compacto">Sin teléfono</Text>
              ) : null}
              {contactLines(client.phone, client.email).map((line) => (
                <Text key={line} variant="compacto">
                  {line}
                </Text>
              ))}
            </View>
          </View>
        </View>
      </ScreenHeader>
      <FootScrollView
        contentContainerStyle={bodyScroll.content}
        ref={scroller}
        refreshControl={refreshControl}
        style={bodyScroll.scroll}
        testID="client-overview-scroll"
      >
        {pending ? (
          <PendingInvitationCard
            clientEmail={client.email}
            clientId={client.id}
            clientName={client.name}
            onCancelled={() => navigation.popToTop()}
            reopened={reopened}
          />
        ) : null}
        {client.accountStatus === "active" ? <ClientBouncedEmail clientId={client.id} /> : null}
        {subscription === null ? (
          inReview === null ? (
            // E-C10 draws the state alone; a pending Account (E-C12) and the
            // Coordinator's file (E-C10b) keep their sentence.
            <StateCard
              action={canBuy && !coordinator ? cash : undefined}
              display
              icon="money"
              testID="client-no-plan"
              note={
                noSale
                  ? noPlanSaleLine
                  : pending
                    ? "Puede comprar su plan ahora, aunque todavía no haya activado su cuenta."
                    : coordinator
                      ? closed
                        ? "Registra un pago para activar un plan."
                        : "Registra un pago para activar un plan y poder reservarle clases."
                      : undefined
              }
              title="Sin plan activo"
            />
          ) : null
        ) : (
          <>
            <ClientPlanCard
              active={active}
              nextPlan={ahead === null ? futurePlan : null}
              paused={pauses.running}
              startsLater={ahead !== null}
              subscription={subscription}
            />
            <ClientFreezeRow
              onOpen={({ id }) =>
                navigation.navigate("HealthPauseDetail", { ...context, pauseId: id })
              }
              pauses={pauses}
            />
            {opensLine === null ? null : (
              <NoticeRow icon="info" message={opensLine} testID="client-plan-opens" />
            )}
            {noSale ? <NoticeRow icon="info" message={noPlanSaleLine} /> : null}
          </>
        )}
        {inReview === null ? null : (
          // E-C10a: a QR payment waiting for administration, under her plan
          // when she has one; the API would refuse a second payment.
          // R22: the same row as «En pausa».
          <RowCard testID="client-payment-in-review">
            <PlainRow
              accessibilityLabel={`Pago por revisar. ${inReview.planName} · lo confirma administración`}
              detail={`${inReview.planName} · lo confirma administración`}
              detailWhole
              icon="document"
              label="Pago por revisar"
            />
          </RowCard>
        )}
        {coordinator ? (
          <>
            {/* E-C14 / C10b: WhatsApp and the phone, outline when «Registrar pago» is the solid one. */}
            <ClientContactActions
              logging={logging}
              look={noPlanSale ? "outline" : "solid"}
              target={contactTarget}
            />
            {noPlanSale ? <PrimaryButton {...cash} /> : null}
            <ClientContactsCard logging={logging} target={contactTarget} />
          </>
        ) : pair ? (
          // Staff pick E4 A: «Reservar clase» solid, «Registrar pago» beside it.
          <View style={styles.pair} testID="client-overview-actions">
            {canBook ? (
              <View style={styles.wide}>
                <PrimaryButton {...book} />
              </View>
            ) : null}
            {canBuy ? (
              <View style={styles.wide}>
                {canBook ? <OutlinedButton {...cash} /> : <PrimaryButton {...cash} />}
              </View>
            ) : null}
          </View>
        ) : null}
        <ClientSalesCard
          clientId={client.id}
          onReported={() => setReported("Avisamos a administración")}
        />
        <RowCard testID="client-overview-rows">
          {coordinator && subscription !== null && canBook ? (
            <PlainRow icon="calendar" {...book} />
          ) : null}
          {coordinator && subscription !== null && canBuy ? (
            <PlainRow icon="money" {...cash} />
          ) : null}
          {/* Redesign E-C08: each row's icon on a disc, the next booking under its title. */}
          <PlainRow
            accessibilityLabel={
              data.nextBooking
                ? `Reservas, Próxima: ${formatDateTime(data.nextBooking.startsAt)}`
                : "Reservas"
            }
            detail={
              data.nextBooking ? `Próxima: ${formatDateTime(data.nextBooking.startsAt)}` : undefined
            }
            icon="calendar"
            label="Reservas"
            onPress={() => navigation.navigate("ClientBookings", context)}
            testID="client-overview-bookings"
          />
          <PlainRow
            icon="clock"
            label="Historial de clases"
            onPress={() => navigation.navigate("ClientHistory", context)}
            testID="client-overview-history"
          />
          {pauses.canGive ? (
            <PlainRow
              icon="circlePause"
              label="Pausa por salud"
              onPress={() => navigation.navigate("HealthPause", context)}
              testID="client-overview-health-pause"
            />
          ) : null}
        </RowCard>
      </FootScrollView>
      {reportedToast === null ? null : <BrandToast brief title={reportedToast} />}
      {pauseToast === null ? null : <BrandToast onClose={forgetPause} title={pauseToast} />}
      {logging.overlay}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Board E-C08 (audit E27): the phone and the email in plain text under her name.
  contactBox: { alignSelf: "flex-start" },
  gapped: { gap: spacing.md },
  identity: { alignItems: "center", flexDirection: "row", gap: spacing.mdLg },
  identityBody: { flex: 1, gap: spacing.smd },
  pair: { flexDirection: "row", gap: spacing.smLg },
  wide: { flex: 1 },
  screen: { paddingHorizontal: spacing.lg },
});

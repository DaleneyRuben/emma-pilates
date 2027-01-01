import type { ClientSubscriptionDto } from "@pilates/api-contracts";
import {
  formatBolivianos,
  NoticeRow,
  PrimaryButton,
  QueryFailure,
  spacing,
  Text,
} from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { shownPlanName } from "../booking/booked-subscription";
import { balancedText } from "../home/balanced-text";
import { formatCivilDate } from "../home/home-format";
import { FreezeCard } from "./freeze-card";
import { freezeCardState } from "./freeze-card-state";
import type { MiPlanCase, MiPlanRow } from "./mi-plan-case";
import { MiPlanHead } from "./mi-plan-page";
import { MiPlanRingView } from "./mi-plan-ring";
import { PauseCard } from "./pause-card";
import { ActionRow, ActionRows, InfoRow } from "./subscription-actions";
import { DetailRows } from "./subscription-parts";

type Go = { onBook: () => void; onPlans: () => void };

const fromPrice = (centavos: number | null | undefined) =>
  centavos == null ? undefined : `Paquetes desde ${formatBolivianos(centavos)}.`;

/** At its own size, half the discount's note fits a 320 pt phone in one line. */
const noteTail = 34;

/** The one solid button, or the words in its place. */
function MiPlanButton({
  onBook,
  onPlans,
  onRegularize,
  pause,
  plansFrom,
  shown,
}: Go & {
  onRegularize: () => void;
  pause: ClientSubscriptionDto["pause"];
  plansFrom: string | undefined;
  shown: MiPlanCase;
}) {
  const { fontScale } = useWindowDimensions();
  const { action, renewNote } = shown;
  if (action.kind === "none") return null;
  if (action.kind === "opens") {
    return (
      <View testID="subscription-to-start">
        <NoticeRow centred icon="info" message={action.line} />
      </View>
    );
  }
  if (action.kind === "regularize" || action.kind === "review") {
    return pause == null ? null : <PauseCard onRegularize={onRegularize} pause={pause} />;
  }
  const [button, note] = {
    book: [{ label: "Reservar una clase", onPress: onBook }, null] as const,
    bookFree: [{ label: "Reservar mi clase gratis", onPress: onBook }, null] as const,
    buy: [{ label: "Comprar un plan", onPress: onPlans }, plansFrom ?? null] as const,
    renew: [{ label: "Renovar mi plan", onPress: onPlans }, renewNote] as const,
  }[action.kind];
  return (
    <View style={styles.button} testID="subscription-action">
      <PrimaryButton {...button} />
      {note === null ? null : (
        <Text accessibilityLabel={note} style={styles.note} variant="compacto">
          {fontScale > 1.15 ? note : balancedText(note, noteTail)}
        </Text>
      )}
    </View>
  );
}

/** Mi plan for a Plan in force: its ring and one solid button, then the rest as rows (follow-up 361). */
export function planInForce({
  data,
  onBook,
  onFreeze,
  onPlans,
  onRegularize,
  onRetryBookings,
  onWithdrawn,
  packagesFromPriceCentavos,
  shown,
  today,
  unread,
}: Go & {
  data: ClientSubscriptionDto;
  onFreeze: () => void;
  onRegularize: () => void;
  onRetryBookings: () => void;
  onWithdrawn: (withdrawn: boolean, notice?: string) => void;
  packagesFromPriceCentavos: number | null | undefined;
  shown: MiPlanCase;
  today: string;
  /** A guest whose bookings could not be read: nobody knows whether her class is booked. */
  unread: boolean;
}): { main: ReactNode; more: ReactNode } {
  const { freeze, nextSubscription, pause, previousPlan } = data;
  const subscription = data.subscription!;
  const plansFrom = fromPrice(packagesFromPriceCentavos);
  const cardState = freeze == null ? null : freezeCardState(freeze, today);
  // An approved pause already moved the next plan: its row says both days, once.
  const movedFrom =
    (cardState === "approved" || cardState === "running") &&
    freeze?.nextPlanStartsOnAfter === nextSubscription?.startsOn
      ? freeze?.nextPlanStartsOn
      : undefined;
  const row: Record<MiPlanRow, ReactNode> = {
    book: (
      <ActionRow
        icon="calendar"
        key="book"
        label="Reservar una clase"
        note={`Hasta el ${formatCivilDate(subscription.endsOn)}`}
        onPress={onBook}
      />
    ),
    buy: (
      <ActionRow
        icon="credit"
        key="buy"
        label="Comprar un plan"
        note={plansFrom}
        onPress={onPlans}
      />
    ),
    freeze:
      freeze == null || cardState === null ? null : (
        <FreezeCard
          freeze={freeze}
          key="freeze"
          nextPlanSaid={movedFrom !== undefined}
          onWithdrawn={onWithdrawn}
          planEndsOn={subscription.endsOn}
          state={cardState}
        />
      ),
    next:
      nextSubscription == null ? null : (
        <InfoRow
          icon="calendar"
          key="next"
          note={`${nextSubscription.planName} · ya está pagado.${movedFrom === undefined ? "" : ` Antes, el ${formatCivilDate(movedFrom)}.`}`}
          text={`Tu próximo plan empieza el ${formatCivilDate(nextSubscription.startsOn)}.`}
        />
      ),
    pause: (
      <ActionRow
        icon="circlePause"
        key="pause"
        label={freeze?.state === "refused" ? "Volver a pedir una pausa" : "Pausar plan"}
        note="Hasta 15 días, una vez por plan"
        onPress={onFreeze}
      />
    ),
    renew: (
      <ActionRow
        icon="refresh"
        key="renew"
        label="Renovar mi plan"
        note={shown.renewNote ?? undefined}
        onPress={onPlans}
      />
    ),
  };
  return {
    main: (
      <>
        {unread ? (
          <>
            <MiPlanHead title="Mi plan" />
            <QueryFailure
              label="No pudimos cargar tus reservas."
              onRetry={onRetryBookings}
              variant="card"
            />
          </>
        ) : (
          <>
            <MiPlanHead eyebrow lines={shown.lines} state={shown.state} title={shown.title} />
            <MiPlanRingView ring={shown.ring} />
          </>
        )}
        <MiPlanButton
          onBook={onBook}
          onPlans={onPlans}
          onRegularize={onRegularize}
          pause={pause}
          plansFrom={plansFrom}
          shown={shown}
        />
      </>
    ),
    more: (
      <>
        {shown.rows.length === 0 ? null : (
          <ActionRows>{shown.rows.map((name) => row[name])}</ActionRows>
        )}
        <View style={styles.details}>
          <DetailRows rows={shown.details} title="Detalles" />
        </View>
        {previousPlan === undefined ? null : (
          <View style={styles.details}>
            <DetailRows
              rows={[
                [
                  shownPlanName(previousPlan.planName),
                  `Venció el ${formatCivilDate(previousPlan.endsOn)}`,
                ],
              ]}
              title="Último plan"
            />
          </View>
        )}
      </>
    ),
  };
}

const styles = StyleSheet.create({
  button: { gap: spacing.smLg },
  details: { marginTop: spacing.smLg },
  note: { textAlign: "center" },
});

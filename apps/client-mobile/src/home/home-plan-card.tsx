import type { ClientSubscriptionDto } from "@pilates/api-contracts";
import {
  bookingNoticeLine,
  formatBolivianos,
  illustrations,
  MainCard,
  NoticeRow,
  PrimaryButton,
  spacing,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { guestPassCopy } from "./guest-pass-copy";
import { promotionCardMaxWidth } from "./promotion-image";

/**
 * The main card for a Guest Pass (walkthrough n.º 56, 60; redesign C02f): who
 * invited her as the eyebrow (lote 2: never her friend's initials), its free
 * class and its date, then the next step as the one solid button under it.
 */
export function GuestPassCard({
  closed = false,
  onBook,
  onDetail,
  onPurchase,
  view,
}: {
  /** The studio has not opened booking yet. */
  closed?: boolean;
  onBook: () => void;
  onDetail: () => void;
  onPurchase: () => void;
  view: Pick<ClientSubscriptionDto, "status" | "subscription" | "nextSubscription">;
}) {
  const copy = guestPassCopy(view);
  if (copy === null) return null;
  const action =
    copy.next === "purchase"
      ? { label: "Comprar un plan", onPress: onPurchase, testID: "home-buy-plan" }
      : copy.next === "book"
        ? { label: "Reservar mi clase gratis", onPress: onBook, testID: "home-book-guest" }
        : { label: "Mi plan", onPress: onDetail, testID: "home-plan-detail" };
  return (
    <View style={styles.capped} testID="home-guest-pass-card">
      {/* C02f–C02f3: who invited her is the eyebrow (never her friend's
          initials); the date or the reason is a line with its icon. */}
      <MainCard
        emptyFooter
        eyebrow={
          copy.invitedBy === undefined ? copy.eyebrow : `Te invitó ${copy.invitedBy.firstName}`
        }
        figure={
          copy.next === "detail"
            ? { bottom: 6, right: -70, source: illustrations.cobraWhite, width: 160 }
            : { bottom: 10, right: -46, source: illustrations.cobraWhite, width: 180 }
        }
        lines={[{ icon: copy.next === "detail" ? "info" : "calendar", text: copy.note }]}
        testID="home-guest-main"
        textWidth={copy.next === "detail" ? 300 : 224}
        title={copy.title}
      />
      {closed && copy.next === "book" ? (
        <NoticeRow icon="info" message={bookingNoticeLine} testID="home-guest-waits" />
      ) : (
        <PrimaryButton {...action} />
      )}
    </View>
  );
}

/** C02j (walkthrough n.º 22): her friend's code gave no free class this time. */
export function InactiveInviteNotice({ hostFirstName }: { hostFirstName: string }) {
  return (
    <NoticeRow
      icon="gift"
      message="Esta vez tu cuenta no incluye la clase gratis."
      style={styles.noticeCapped}
      testID="home-inactive-invite"
      title={`El código de ${hostFirstName} todavía no está activo`}
    />
  );
}

/**
 * Inicio's main card without a Plan (walkthrough n.º 5; redesign C02b): the
 * owner's title, the sentence, the price as the white label and the drawing;
 * «Comprar un plan» is the screen's one solid button under it.
 */
export function PurchasePlanCard({
  onPurchase,
  packagesFromPriceCentavos,
}: {
  onPurchase: () => void;
  packagesFromPriceCentavos: number | null | undefined;
}) {
  const fromPrice =
    packagesFromPriceCentavos === null || packagesFromPriceCentavos === undefined
      ? undefined
      : `Desde ${formatBolivianos(packagesFromPriceCentavos)}`;
  return (
    <View style={styles.capped} testID="home-purchase-card">
      <MainCard
        compact
        // With no price to show the row stays, so the drawing is never cut.
        emptyFooter
        figure={{ bottom: 50, right: -44, source: illustrations.sideWhite, width: 170 }}
        pill={fromPrice}
        testID="home-purchase-main"
        textWidth={214}
        title="Elige tu plan y empieza a moverte"
      />
      <PrimaryButton label="Comprar un plan" onPress={onPurchase} testID="home-buy-plan" />
    </View>
  );
}

const styles = StyleSheet.create({
  // UX-012: on a tablet the card and its button line up at the left, 720 at most.
  capped: {
    alignSelf: "flex-start",
    gap: spacing.md,
    maxWidth: promotionCardMaxWidth,
    width: "100%",
  },
  noticeCapped: { alignSelf: "flex-start", maxWidth: promotionCardMaxWidth, width: "100%" },
});

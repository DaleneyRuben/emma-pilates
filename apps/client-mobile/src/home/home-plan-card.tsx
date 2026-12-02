import type { ClientSubscriptionDto } from "@pilates/api-contracts";
import {
  colors,
  formatBolivianos,
  Glyph,
  illustrations,
  MainCard,
  PrimaryButton,
  spacing,
  surfaces,
  Text,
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
  onBook,
  onDetail,
  onPurchase,
  view,
}: {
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
        eyebrow={
          copy.invitedBy === undefined ? copy.eyebrow : `Te invitó ${copy.invitedBy.firstName}`
        }
        figure={{ bottom: 10, right: -46, source: illustrations.cobraWhite, width: 180 }}
        lines={[{ icon: copy.next === "detail" ? "alert" : "calendar", text: copy.note }]}
        textWidth={copy.next === "detail" ? 300 : 224}
        title={copy.title}
      />
      <PrimaryButton {...action} />
    </View>
  );
}

/** C02j (walkthrough n.º 22): her friend's code gave no free class this time. */
export function InactiveInviteNotice({ hostFirstName }: { hostFirstName: string }) {
  return (
    <View style={[styles.notice, styles.capped]} testID="home-inactive-invite">
      <View style={styles.noticeDisc}>
        <Glyph color={colors.text} name="gift" size={20} strokeWidth={1.7} />
      </View>
      <View style={styles.noticeText}>
        <Text variant="titulo-fila">{`El código de ${hostFirstName} todavía no está activo`}</Text>
        <Text variant="cuerpo">Esta vez tu cuenta no incluye la clase gratis.</Text>
      </View>
    </View>
  );
}

/**
 * Inicio's main card without a Plan (walkthrough n.º 5; redesign C02b): the
 * owner's title, the sentence, the price as the white label and the drawing;
 * «Comprar un plan» is the screen's one solid button under it.
 */
export function PurchasePlanCard({
  onPurchase,
  plansFromPriceCentavos,
}: {
  onPurchase: () => void;
  plansFromPriceCentavos: number | null | undefined;
}) {
  const fromPrice =
    plansFromPriceCentavos === null || plansFromPriceCentavos === undefined
      ? undefined
      : `Desde ${formatBolivianos(plansFromPriceCentavos)}`;
  return (
    <View style={styles.capped} testID="home-purchase-card">
      <MainCard
        compact
        figure={{ bottom: 50, right: -44, source: illustrations.sideWhite, width: 170 }}
        pill={fromPrice}
        textWidth={214}
        title="Elige tu plan y empieza a moverte"
      >
        <Text style={styles.purchaseNote} tone="onDark" variant="compacto">
          Mat y Reformer · paga por QR o en el estudio
        </Text>
      </MainCard>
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
  notice: {
    ...surfaces.card,
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.lg,
  },
  noticeDisc: {
    alignItems: "center",
    backgroundColor: colors.surfaceSubtle,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  noticeText: { flex: 1, gap: spacing.xs },
  purchaseNote: { maxWidth: 214 },
});

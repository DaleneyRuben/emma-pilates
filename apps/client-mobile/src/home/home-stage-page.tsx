import { type ClientProfileDto, formatMoney, type PaymentDto } from "@pilates/api-contracts";
import {
  BandScrollView,
  bookingNoticeLine,
  floatingTabBarClearance,
  formatBolivianos,
  Screen,
  spacing,
  useWideScreen,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import type { ReactElement, ReactNode } from "react";
import { type RefreshControlProps, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { bookingList } from "../booking/booking-list";
import { useResendReceipt } from "../payments/use-resend-receipt";
import { PresaleHomeStage } from "../presale/presale-request";
import type { GuestPassCopy } from "./guest-pass-copy";
import { HomeHeader } from "./home-header";
import type { HomeNavigation } from "./home-navigation";
import { HomeOpenPurchase } from "./home-open-purchase";
import { InactiveInviteNotice } from "./home-plan-card";
import { StageShortcuts } from "./home-shortcuts";
import { HomeStage, HomeStageContext } from "./home-stage";
import { type HomeStageCase, stageContent } from "./home-stage-case";
import { homeStageLayout } from "./home-stage-layout";
import { PhonePrompt } from "./phone-prompt";
import { bookingOpensLine, startsOnLine } from "./plan-to-start-card";

/** «Paquete de 8 clases · Bs 502». */
const paidLine = (payment: PaymentDto) =>
  `${payment.planName} · ${formatMoney(payment.amountDueCentavos)}`;

/** C02d: the receipt was rejected; she sends another for the same Plan. */
function RejectedStage({ payment }: { payment: PaymentDto }) {
  const { busy, error, resend } = useResendReceipt();
  return (
    <HomeStage
      action={{
        busy,
        icon: "upload",
        label: "Subir otro comprobante",
        onPress: () => void resend(payment),
        testID: "home-payment-resend",
      }}
      error={error}
      lines={[paidLine(payment), ...(payment.rejectionReason ? [payment.rejectionReason] : [])]}
      testID="home-payment-card"
      title="No pudimos confirmar tu pago"
    />
  );
}

/** C02f–C02f7: her free class, once used, or the Plan she bought after it. */
function GuestStage({ closed, copy }: { closed: boolean; copy: GuestPassCopy }) {
  const navigation = useNavigation<HomeNavigation>();
  const waits = closed && copy.next === "book";
  const action = {
    book: {
      label: "Reservar mi clase gratis",
      onPress: () => navigation.navigate("Booking", bookingList()),
      testID: "home-book-guest",
    },
    detail: {
      label: "Mi plan",
      onPress: () => navigation.navigate("Subscription"),
      testID: "home-plan-detail",
    },
    purchase: {
      label: "Comprar un plan",
      onPress: () => navigation.navigate("Plans"),
      testID: "home-buy-plan",
    },
  }[copy.next];
  return (
    <HomeStage
      action={waits ? undefined : action}
      eyebrow={
        copy.invitedBy === undefined ? copy.eyebrow : `Te invitó ${copy.invitedBy.firstName}`
      }
      lines={[copy.note]}
      testID="home-guest-pass-card"
      title={copy.title}
      waits={
        waits ? { icon: "info", message: bookingNoticeLine, testID: "home-guest-waits" } : undefined
      }
    />
  );
}

function StageBody({
  closed,
  first,
  packagesFromPriceCentavos,
  stage,
}: {
  closed: boolean;
  first: boolean;
  packagesFromPriceCentavos: number | null | undefined;
  stage: HomeStageCase;
}) {
  const navigation = useNavigation<HomeNavigation>();
  switch (stage.kind) {
    case "ahead": {
      const detail = {
        label: "Mi plan",
        onPress: () => navigation.navigate("Subscription"),
        testID: "home-plan-detail",
      };
      return (
        <HomeStage
          action={
            stage.open
              ? {
                  label: "Reservar una clase",
                  onPress: () => navigation.navigate("Booking", bookingList()),
                  testID: "home-book",
                }
              : detail
          }
          eyebrow={`Tu plan · ${stage.plan.planName}`}
          lines={[bookingOpensLine(stage.opensOn, stage.open, first)]}
          second={stage.open ? detail : undefined}
          testID="home-plan-to-start"
          title={startsOnLine(stage.plan.startsOn)}
        />
      );
    }
    case "guest":
      return <GuestStage closed={closed} copy={stage.copy} />;
    case "rejected":
      return <RejectedStage payment={stage.payment} />;
    case "review":
      return (
        <HomeStage
          action={{
            label: "Ver estado del pago",
            onPress: () => navigation.navigate("PaymentStatus"),
            testID: "home-payment-status",
          }}
          lines={[paidLine(stage.payment), "Te avisamos apenas el estudio lo confirme."]}
          testID="home-payment-card"
          title="Tu pago está en revisión"
        />
      );
    case "soon":
      return <PresaleHomeStage onSeeWhatsComing={() => navigation.navigate("Plans")} />;
    case "unsent":
      return (
        <HomeOpenPurchase
          hasActivePlan={false}
          onChoosePlan={() => navigation.navigate("Plans", { purchaseClosed: true })}
          onOpenPayment={() =>
            navigation.navigate("Payment", { purchaseIntentId: stage.purchase.id })
          }
          onOpenStatus={() => navigation.navigate("PaymentStatus")}
          purchase={stage.purchase}
          staged
        />
      );
    case "buy":
      return (
        <HomeStage
          action={{
            label: "Comprar un plan",
            onPress: () => navigation.navigate("Plans"),
            testID: "home-buy-plan",
          }}
          lines={
            packagesFromPriceCentavos == null
              ? []
              : [`Desde ${formatBolivianos(packagesFromPriceCentavos)}`]
          }
          testID="home-purchase-card"
          title="Elige tu plan y empieza a moverte"
        />
      );
  }
}

/**
 * Inicio's page with the big drawing (follow-up 360, `homeStageCase`): the
 * greeting, its notices, the drawing with what comes next, the promotions
 * under its button, and the shortcuts.
 */
export function HomeStagePage({
  closed,
  first,
  inviteHost,
  offline,
  packagesFromPriceCentavos,
  profile,
  promotions,
  refreshControl,
  shortcuts,
  stage,
}: {
  /** The studio has not opened booking yet. */
  closed: boolean;
  /** No Plan of hers ended before the one that starts later. */
  first: boolean;
  /** C02j: whose code gave no free class this time. */
  inviteHost: string | undefined;
  /** Null while there is connection. */
  offline: ReactNode;
  packagesFromPriceCentavos: number | null | undefined;
  profile: ClientProfileDto;
  /** Null when there is none to show. */
  promotions: ReactNode;
  refreshControl: ReactElement<RefreshControlProps>;
  shortcuts: ReactNode;
  stage: HomeStageCase;
}) {
  const navigation = useNavigation<HomeNavigation>();
  const { fontScale, height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = useWideScreen();
  const layout = homeStageLayout(
    { fontScale, foot: floatingTabBarClearance(insets.bottom), height, top: insets.top, width },
    wide,
    stageContent(stage, {
      invite: inviteHost !== undefined,
      promotion: promotions !== null,
    }),
  );
  return (
    <Screen decoration="none" style={styles.screen}>
      <BandScrollView
        contentContainerStyle={styles.content}
        refreshControl={refreshControl}
        testID="home-scroll"
      >
        <HomeHeader
          onNotifications={() => navigation.navigate("Notifications")}
          onProfile={() => navigation.navigate("ProfileTab")}
          profile={profile}
          tabletWidth={layout.side === undefined ? 720 : 1080}
          titleVariant={layout.hello}
        />
        {offline === null && inviteHost === undefined ? null : (
          <View
            style={[
              styles.notices,
              wide && [styles.wideNotices, { maxWidth: layout.side === undefined ? 720 : 1080 }],
            ]}
          >
            <View style={[styles.noticeStack, wide && styles.wideStack]}>
              {offline}
              {inviteHost === undefined ? null : (
                <InactiveInviteNotice hostFirstName={inviteHost} />
              )}
            </View>
          </View>
        )}
        <StageShortcuts.Provider value={wide ? "tablet" : "phone"}>
          <HomeStageContext.Provider
            value={{ layout, promotions, shortcuts: stage.kind === "guest" ? null : shortcuts }}
          >
            <StageBody
              closed={closed}
              first={first}
              packagesFromPriceCentavos={packagesFromPriceCentavos}
              stage={stage}
            />
          </HomeStageContext.Provider>
        </StageShortcuts.Provider>
      </BandScrollView>
      <PhonePrompt client={profile} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.xxl },
  notices: { marginBottom: spacing.md, marginTop: spacing.xs },
  noticeStack: { gap: spacing.md },
  screen: { paddingBottom: 0 },
  wideNotices: { alignSelf: "center", width: "100%" },
  wideStack: { maxWidth: 460 },
});

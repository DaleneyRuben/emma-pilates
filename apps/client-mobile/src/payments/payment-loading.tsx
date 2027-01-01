import {
  Bone,
  BoneButton,
  brand,
  colors,
  LoadingState,
  radii,
  Screen,
  spacing,
  Text,
  useWideScreen,
} from "@pilates/mobile-core";
import { useContext } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { PaymentPage, usePaymentLayout } from "./payment-page";
import { reviewLayout } from "./review-layout";

/** The QR's place while it loads (C10l, C10q): a square of its size, 108 on a card. */
export function QrBone({ size = 108, testID }: { size?: number; testID?: string }) {
  return <Bone height={size} radius={radii.cell} testID={testID} width={size} />;
}

/** One bar on a rose layer, whose own colour is the bones'. */
function LayerBar({ height, width }: { height: number; width: number }) {
  return <View style={[styles.layerBar, { height, width }]} />;
}

/**
 * C10l: the payment's own page while it loads: the amount on the ground, the QR
 * and the receipt on their layers, the button. `title` heads «Regulariza tu pago».
 */
export function PaymentLoading({ onBack, title }: { onBack: () => void; title?: string }) {
  const layout = usePaymentLayout();
  return (
    <PaymentPage
      action={<BoneButton />}
      amount={
        <View>
          {title === undefined ? null : (
            <Text accessibilityRole="header" style={styles.title} variant="titulo-seccion">
              {title}
            </Text>
          )}
          <LoadingState label="Cargando pago">
            <Bone height={16} width={104} />
            <Bone height={38} testID="payment-loading-amount" width={170} />
            <Bone height={16} width={210} />
          </LoadingState>
        </View>
      }
      layout={layout}
      onBack={onBack}
      qr={
        <View style={styles.qr}>
          <LayerBar height={20} width={220} />
          <View style={styles.qrCard}>
            <QrBone size={layout.qr} testID="payment-loading-qr" />
          </View>
        </View>
      }
      receipt={
        <View
          style={[styles.receipt, { minHeight: layout.layer.row }]}
          testID="payment-loading-receipt"
        >
          <LayerBar height={20} width={190} />
        </View>
      }
    />
  );
}

/** C11a: the result's page: its title in the middle, the drawing, and the facts on their layer. */
export function PaymentStatusLoading() {
  const { fontScale, height, width } = useWindowDimensions();
  const insets = useContext(SafeAreaInsetsContext);
  const layout = reviewLayout(
    { fontScale, height, insetBottom: insets?.bottom ?? 0, insetTop: insets?.top ?? 0, width },
    useWideScreen(),
  );
  const drawing = Math.min(layout.figureRoom, layout.figure.width) * 0.78;
  return (
    <Screen decoration="none" edges={[]} style={styles.statusScreen}>
      <LoadingState label="Cargando pago">
        <View style={[styles.words, { paddingTop: layout.titleTop }]}>
          <Bone height={32} testID="payment-status-loading-title" width={230} />
          <Bone height={16} width={200} />
        </View>
        <View style={styles.drawing}>
          <Bone
            height={drawing}
            radius={drawing / 2}
            testID="payment-status-loading-drawing"
            width={drawing}
          />
        </View>
        <View
          style={[
            styles.statusLayer,
            {
              borderTopLeftRadius: layout.radius,
              borderTopRightRadius: layout.radius,
              paddingBottom: layout.foot,
              paddingTop: layout.padding,
            },
          ]}
          testID="payment-status-loading-layer"
        >
          <View style={styles.statusColumn}>
            {[0, 1].map((index) => (
              <View key={index} style={styles.statusRow}>
                <LayerBar height={14} width={60} />
                <LayerBar height={14} width={110} />
              </View>
            ))}
            <View style={[styles.statusButton, { marginTop: layout.buttonGap }]} />
          </View>
        </View>
      </LoadingState>
    </Screen>
  );
}

/** C16l: the code's card, the button and the month's line, under the title that stays. */
export function InviteLoading() {
  return (
    <LoadingState label="Cargando invitaciones">
      <View style={styles.invite}>
        <Bone height={14} radius={7} width={70} />
        <Bone height={34} radius={radii.cell} testID="invite-loading-code" width={150} />
        <View style={styles.inviteButton}>
          <Bone height={56} radius={radii.button} testID="invite-loading-button" width="100%" />
        </View>
        <Bone height={14} radius={7} width={96} />
      </View>
    </LoadingState>
  );
}

const styles = StyleSheet.create({
  invite: { gap: 8 },
  inviteButton: { paddingBottom: 18, paddingTop: 8 },
  drawing: { alignItems: "center", flexGrow: 1, justifyContent: "center" },
  // White at 62 %, so the layer keeps its own colour under the bars.
  layerBar: { backgroundColor: "rgba(255, 253, 250, 0.62)", borderRadius: 8 },
  qr: { gap: 13 },
  // The card and its foot, as the QR's own.
  qrCard: {
    alignSelf: "center",
    backgroundColor: colors.card,
    borderRadius: 24,
    marginBottom: 16,
    opacity: 0.75,
    padding: 14,
  },
  receipt: { justifyContent: "center" },
  statusButton: {
    backgroundColor: "rgba(255, 253, 250, 0.62)",
    borderRadius: radii.button,
    height: 54,
  },
  statusColumn: { alignSelf: "center", maxWidth: 460, width: "100%" },
  statusLayer: { backgroundColor: brand.tint, paddingHorizontal: spacing.lg },
  statusRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 46,
  },
  statusScreen: { padding: 0 },
  title: { marginBottom: 12 },
  words: { alignItems: "center", gap: spacing.md },
});

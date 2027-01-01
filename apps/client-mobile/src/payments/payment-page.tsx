import {
  BandScrollView,
  brand,
  colors,
  Glyph,
  Screen,
  Text,
  PlacedHeader,
} from "@pilates/mobile-core";
import { type ReactNode, useContext } from "react";
import { StyleSheet, useWindowDimensions, View, type ViewStyle } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { balancedText } from "../home/balanced-text";
import { formatBolivianos } from "../plans/plan-format";
import { useBackLabel } from "../ui/back-label";
import { LayerFade } from "../ui/layer-fade";
import { paymentLayerRadius, paymentLayout, type PaymentLayout, planLines } from "./payment-layout";
import { PaymentNote } from "./payment-note";

export function usePaymentLayout(): PaymentLayout {
  const { fontScale, height, width } = useWindowDimensions();
  const insetTop = useContext(SafeAreaInsetsContext)?.top ?? 0;
  return paymentLayout({ fontScale, height, insetTop, width });
}

/** «Monto exacto», what she pays and for what: the page's own title. */
export function PaymentAmount({
  amountCentavos,
  deadline,
  extra,
  layout,
  planName,
  refused = null,
  title,
}: {
  amountCentavos: number;
  /** «Envíalo hasta mañana a las 18:20» (I2-pago). */
  deadline?: string;
  /** Beside the Plan, or under it: «empieza hoy». */
  extra: string | null;
  layout: PaymentLayout;
  planName: string | undefined;
  /** Why the last receipt was refused. */
  refused?: string | null;
  /** «Regulariza tu pago», over the amount. */
  title?: string;
}) {
  return (
    <View testID="payment-hero">
      {title === undefined ? null : (
        <Text accessibilityRole="header" style={styles.title} variant="titulo-seccion">
          {title}
        </Text>
      )}
      <Text variant="titulo-fila">Monto exacto</Text>
      <Text
        accessibilityRole={title === undefined ? "header" : undefined}
        maxFontSizeMultiplier={1.15}
        variant="cifra-grande"
      >
        {formatBolivianos(amountCentavos)}
      </Text>
      <View style={styles.plan}>
        {planLines(planName, extra, layout).map((line) => (
          <Text key={line} variant="cuerpo">
            {line}
          </Text>
        ))}
      </View>
      {deadline === undefined ? null : (
        <View style={styles.deadline}>
          <Glyph color={colors.text} name="clock" size={17} strokeWidth={1.7} />
          <Text style={styles.words} variant="valor">
            {deadline}
          </Text>
        </View>
      )}
      {refused === null ? null : <PaymentNote danger message={refused} style={styles.refused} />}
    </View>
  );
}

/** One layer over the end of the one before it; the last holds the button. */
function Layer({
  children,
  layout,
  place,
}: {
  children: ReactNode;
  layout: PaymentLayout;
  place: "last" | "qr" | "receipt" | "review";
}) {
  const { bottom, first, last, margin, top } = layout.layer;
  const panel = layout.panelLeft !== undefined;
  const insetBottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const own: Record<typeof place, ViewStyle> = {
    last: {
      backgroundColor: panel ? brand.marfil : undefined,
      flexGrow: 1,
      marginTop: -paymentLayerRadius,
      paddingBottom: Math.max(insetBottom, 14),
      paddingTop: last,
    },
    qr: {
      backgroundColor: brand.tint,
      marginTop: top,
      // The QR's own control already reaches 16 pt under it.
      paddingBottom: bottom - 16,
      paddingTop: first,
    },
    receipt: {
      backgroundColor: brand.rosaEmpolvado,
      marginTop: -paymentLayerRadius,
      paddingBottom: paymentLayerRadius,
    },
    review: { backgroundColor: brand.tint, flexGrow: 1, marginTop: top, paddingTop: 44 },
  };
  return (
    <View
      style={[styles.layer, { paddingHorizontal: margin }, own[place]]}
      testID={`payment-layer-${place}`}
    >
      {/* 2 pt past the rose layer, or its edge shows as a thin line. */}
      {place === "last" && !panel ? (
        <LayerFade
          radius={paymentLayerRadius}
          solid={paymentLayerRadius + 2}
          testID="payment-fade"
        />
      ) : null}
      {/* It runs on to the screen's foot, under what the scroll leaves free. */}
      {place === "review" ? <View pointerEvents="none" style={styles.foot} /> : null}
      {children}
    </View>
  );
}

/**
 * The page of «Pago» and «Regulariza tu pago» (follow-up 361): the amount on
 * the ground and its layers under it, all of it scrolling; on a tablet held
 * sideways the amount stays on the left and the layers scroll on a panel.
 */
export function PaymentPage({
  amount,
  layout,
  notice,
  onBack,
  ...layers
}: {
  amount: ReactNode;
  layout: PaymentLayout;
  /** What stands over the page: sheets and full-screen views. */
  notice?: ReactNode;
  onBack: () => void;
} & (
  | { action: ReactNode; qr: ReactNode; receipt: ReactNode }
  /** In review there is nothing to do: one layer with its line. */
  | { review: string }
)) {
  const backLabel = useBackLabel();
  const { contentTop, margin, panelLeft } = layout;
  const beside = panelLeft !== undefined;
  const pile =
    "review" in layers ? (
      <Layer layout={layout} place="review">
        <View style={styles.review} testID="regularize-in-review">
          <View style={styles.reviewDisc}>
            <Glyph color={colors.text} name="clock" size={27} strokeWidth={1.7} />
          </View>
          <Text accessibilityLabel={layers.review} style={styles.reviewLine} variant="cuerpo">
            {layout.type > 1.2 ? layers.review : balancedText(layers.review, 48)}
          </Text>
        </View>
      </Layer>
    ) : (
      <>
        <Layer layout={layout} place="qr">
          {layers.qr}
        </Layer>
        <Layer layout={layout} place="receipt">
          {layers.receipt}
        </Layer>
        <Layer layout={layout} place="last">
          {layers.action}
        </Layer>
      </>
    );
  const back = (
    <PlacedHeader
      backLabel={backLabel}
      onBack={onBack}
      testID="payment-header"
      top={layout.backTop}
    />
  );
  return (
    <Screen
      branch={layout.branch}
      // Held sideways, the layers stand where the branch would.
      decoration={beside ? undefined : "rama"}
      edges={[]}
      style={styles.screen}
    >
      {beside ? (
        <View
          pointerEvents="box-none"
          style={[styles.beside, { paddingLeft: margin, width: panelLeft - 40 }]}
          testID="payment-side"
        >
          {amount}
        </View>
      ) : null}
      {/* One scroll either way: turning the tablet keeps the QR big (5-22). */}
      <View
        style={beside ? [styles.panel, { left: panelLeft }] : styles.whole}
        testID={beside ? "payment-panel" : undefined}
      >
        <BandScrollView contentContainerStyle={[styles.page, beside && { paddingTop: contentTop }]}>
          {beside ? null : (
            <View
              pointerEvents="box-none"
              style={{ paddingHorizontal: margin, paddingTop: contentTop }}
            >
              {amount}
            </View>
          )}
          {pile}
          {beside ? null : back}
        </BandScrollView>
      </View>
      {beside ? back : null}
      {notice}
    </Screen>
  );
}

const styles = StyleSheet.create({
  beside: { bottom: 60, justifyContent: "center", left: 0, position: "absolute", top: 0 },
  deadline: { alignItems: "center", flexDirection: "row", gap: 6, marginTop: 3 },
  foot: {
    backgroundColor: brand.tint,
    height: 400,
    left: 0,
    position: "absolute",
    right: 0,
    top: "100%",
  },
  layer: {
    borderTopLeftRadius: paymentLayerRadius,
    borderTopRightRadius: paymentLayerRadius,
  },
  page: { flexGrow: 1 },
  panel: { bottom: 0, position: "absolute", right: 0, top: 0 },
  plan: { marginTop: 6 },
  refused: { marginTop: 10 },
  review: { alignItems: "center", gap: 14 },
  reviewDisc: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 28,
    height: 56,
    justifyContent: "center",
    width: 56,
  },
  reviewLine: { textAlign: "center" },
  screen: { padding: 0 },
  title: { marginBottom: 12 },
  whole: { flex: 1 },
  words: { flexShrink: 1 },
});

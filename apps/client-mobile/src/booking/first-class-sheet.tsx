import { formatDateTime } from "@pilates/api-contracts";
import {
  FormSheet,
  illustrations,
  PrimaryButton,
  SheetFact,
  SheetHeading,
  spacing,
  Text,
  TextButton,
  usePushNotifications,
} from "@pilates/mobile-core";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useRef, useState } from "react";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";

import { firstClassTips } from "../studio/studio-rules";
import type { ConfirmedBooking } from "./session-detail-screen";

/** Under this height the drawing gives its room to the last link. */
const shortWindow = 640;

/**
 * Over Mis reservas right after she books her first class (owner, 2026-12-26):
 * the rolled mat with its bow, the class, and what to bring, in place of
 * «Reserva confirmada». The offer of notifications waits until it has left the
 * screen, as iOS shows one modal at a time, and until she is back when she goes
 * on to «Cómo funciona el estudio».
 */
export function FirstClassSheet({
  booking,
  onClose,
  onOpenGuide,
}: {
  /** Her first class, just booked; null at any other time. */
  booking: ConfirmedBooking | null;
  onClose: () => void;
  onOpenGuide: () => void;
}) {
  const { offerPermission } = usePushNotifications();
  const { height } = useWindowDimensions();
  // The class stays written while the sheet slides out.
  const [shown, setShown] = useState(booking);
  if (booking !== null && booking !== shown) setShown(booking);
  const next = useRef<"guide" | "offer" | "offer-on-return">("offer");
  useFocusEffect(
    useCallback(() => {
      if (next.current !== "offer-on-return") return;
      next.current = "offer";
      offerPermission();
    }, [offerPermission]),
  );

  return (
    <FormSheet
      closeTestID="first-class-sheet-close"
      contentStyle={styles.content}
      footFade
      onClose={onClose}
      onDismissed={() => {
        if (next.current === "guide") {
          next.current = "offer-on-return";
          onOpenGuide();
        } else {
          offerPermission();
        }
      }}
      testID="first-class-sheet"
      visible={booking !== null}
    >
      <Image
        accessibilityIgnoresInvertColors
        accessible={false}
        resizeMode="contain"
        source={illustrations.giftedMat}
        style={[styles.drawing, height < shortWindow && styles.shortDrawing]}
        testID="first-class-sheet-drawing"
      />
      <View style={styles.words}>
        <SheetHeading style={styles.title}>¡Tu primera clase está reservada!</SheetHeading>
        {shown === null ? null : (
          <Text style={styles.centred} variant="cuerpo">
            {`${formatDateTime(shown.startsAt)} · ${shown.classTypeName}`}
          </Text>
        )}
      </View>
      <View style={styles.tips}>
        <SheetFact
          icon={firstClassTips.socks.icon}
          size="large"
          text={firstClassTips.socks.sentence}
        />
        <SheetFact
          icon={firstClassTips.arrive.icon}
          size="large"
          text={firstClassTips.arrive.sentence}
        />
      </View>
      <PrimaryButton label="Entendido" onPress={onClose} testID="first-class-sheet-done" />
      <TextButton
        label="Cómo funciona el estudio"
        onPress={() => {
          next.current = "guide";
          onClose();
        }}
        testID="first-class-sheet-guide"
      />
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  centred: { textAlign: "center" },
  content: { gap: spacing.md },
  drawing: { alignSelf: "center", height: 150, width: 188 },
  shortDrawing: { height: 110, width: 138 },
  tips: { gap: spacing.md, paddingBottom: spacing.xs },
  title: { paddingRight: 0, textAlign: "center" },
  words: { gap: spacing.xs, paddingBottom: spacing.xs },
});

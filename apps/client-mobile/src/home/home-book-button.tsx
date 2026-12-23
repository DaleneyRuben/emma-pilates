import { OutlinedButton, PrimaryButton } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { promotionCardMaxWidth } from "./promotion-image";

/**
 * FIX-082 (Inicio option A): the one solid action, under the promotion; a
 * Guest Pass card carries its own. Without a class booked it says so. With no
 * class left either, it is the renewal (idea 13, owner 2026-12-23).
 */
export function HomeBookButton({
  another,
  onBook,
  onRenew,
  ranOut,
  secondary,
}: {
  /** She has a class booked already. */
  another: boolean;
  onBook: () => void;
  onRenew: () => void;
  /** Her Plan has no class left and she can renew it today. */
  ranOut: boolean;
  secondary: boolean;
}) {
  return (
    <View style={styles.underPromotion} testID="home-book-frame">
      {ranOut ? (
        <PrimaryButton label="Renovar mi plan" onPress={onRenew} testID="home-renew" />
      ) : secondary ? (
        <OutlinedButton label="Reservar una clase" onPress={onBook} testID="home-book" />
      ) : (
        <PrimaryButton
          label={another ? "Reservar otra clase" : "Reservar una clase"}
          onPress={onBook}
          testID="home-book"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  underPromotion: {
    alignSelf: "flex-start",
    maxWidth: promotionCardMaxWidth,
    width: "100%",
  },
});

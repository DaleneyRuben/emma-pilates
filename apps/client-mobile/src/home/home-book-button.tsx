import { OutlinedButton, PrimaryButton } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { promotionCardMaxWidth } from "./promotion-image";

/**
 * FIX-082 (Inicio option A): the one solid action, under the promotion; a
 * Guest Pass card carries its own. Without a class booked it says so.
 */
export function HomeBookButton({
  another,
  onPress,
  secondary,
}: {
  /** She has a class booked already. */
  another: boolean;
  onPress: () => void;
  secondary: boolean;
}) {
  return (
    <View style={styles.underPromotion} testID="home-book-frame">
      {secondary ? (
        <OutlinedButton label="Reservar una clase" onPress={onPress} testID="home-book" />
      ) : (
        <PrimaryButton
          label={another ? "Reservar otra clase" : "Reservar una clase"}
          onPress={onPress}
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

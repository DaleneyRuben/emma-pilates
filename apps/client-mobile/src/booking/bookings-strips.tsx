import { NoticeRow, spacing } from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

import { placeIsHersLine } from "./booking-rejection-copy";

/** What Mis reservas says over the list: a failure, or that the place is hers. */
export function BookingsStrips({
  failure,
  holdsPlace,
}: {
  failure: string | null;
  holdsPlace: boolean;
}) {
  return (
    <>
      {failure !== null ? (
        // C05i, C05o: the refusal on the white aviso strip, one Destructivo alert.
        <NoticeRow danger message={failure} style={styles.strip} testID="bookings-failure" />
      ) : null}
      {holdsPlace ? (
        <NoticeRow
          icon="info"
          message={placeIsHersLine}
          style={styles.strip}
          testID="bookings-place-notice"
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({ strip: { marginBottom: spacing.sm } });

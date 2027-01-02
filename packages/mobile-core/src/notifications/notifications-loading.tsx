import { StyleSheet, View } from "react-native";

import { LoadingState } from "../ui/loading-state";
import { Bone, BoneList } from "../ui/skeleton";
import { BoneDiscRow } from "../ui/skeleton-pieces";
import { TabletColumn } from "../ui/tablet-layout";
import { spacing } from "../ui/tokens";

function NotificationBoneRow() {
  return (
    <BoneDiscRow
      disc={40}
      lines={[
        ["52%", 14],
        ["88%", 12],
        ["34%", 12],
      ]}
      linesGap={spacing.sm}
      style={styles.row}
    />
  );
}

/** C19e: a section title over each of two cards of notification rows. */
export function NotificationsLoading() {
  return (
    <View style={styles.area}>
      <LoadingState label="Cargando notificaciones">
        {/* 19T: the list's own centred column. */}
        <TabletColumn gap={spacing.smLg} width={640}>
          {[2, 3].map((rows, index) => (
            <View key={rows} style={[styles.group, index > 0 && styles.later]}>
              <View testID="notifications-loading-title">
                <Bone height={18} width={110} />
              </View>
              <BoneList inset={40 + spacing.md} row={NotificationBoneRow} rows={rows} />
            </View>
          ))}
        </TabletColumn>
      </LoadingState>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { flex: 1, marginTop: spacing.smd },
  group: { gap: spacing.smLg },
  later: { marginTop: spacing.xs },
  row: { paddingVertical: spacing.mdLg },
});

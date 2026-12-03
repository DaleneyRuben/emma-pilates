import {
  NavigationContext,
  useNavigation,
  type NavigationProp,
  type ParamListBase,
} from "@react-navigation/native";
import { type ReactNode, useContext, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { DetailPanelContext } from "./detail-panel-context";
import { ScreenFrameContext } from "./screen";
import { colors, spacing } from "./tokens";

/** The list column of the staff tablet boards (`lista-y-detalle`: 377 pt). */
export const listColumnWidth = 377;

/**
 * Decision 7 on a tablet (redesign `lista-y-detalle`): the list on the left
 * in a 377 pt column with a rosa 200 hairline down its right, the chosen
 * item's detail filling the rest. The two reach the screen's sides; each
 * keeps its own 16 pt margin. Put the screen's header inside `list`.
 */
export function ListDetail({
  detail,
  list,
  testID = "list-detail",
}: {
  detail: ReactNode;
  list: ReactNode;
  testID?: string;
}) {
  const frame = useContext(ScreenFrameContext);
  const side = frame?.left ?? 0;
  return (
    <View style={[styles.split, { marginHorizontal: -side }]} testID={testID}>
      <View style={[styles.list, { paddingHorizontal: side }]} testID={`${testID}-list`}>
        {list}
      </View>
      <View style={styles.detail} testID={`${testID}-detail`}>
        {detail}
      </View>
    </View>
  );
}

/**
 * A phone screen drawn as the detail beside its list: the screen keeps its
 * own content and actions, its «back» (and any `goBack` it calls after a
 * decision) closes the panel instead of leaving the list, and its header
 * shows no back control. Every other move navigates from the list's stack.
 */
export function DetailPanel({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const parent = useNavigation<NavigationProp<ParamListBase>>();
  const navigation = useMemo(
    () => ({ ...parent, goBack: onClose }) as unknown as NavigationProp<ParamListBase>,
    [onClose, parent],
  );
  return (
    <DetailPanelContext.Provider value>
      <NavigationContext.Provider value={navigation}>{children}</NavigationContext.Provider>
    </DetailPanelContext.Provider>
  );
}

/**
 * Which item a list + detail shows: the one tapped, else the first, so the
 * panel is never empty while the list has something; `null` with an empty
 * list. `close` (a decided item leaving the list) falls back to the first.
 */
export function useListDetail(ids: readonly string[]): {
  chosenId: string | null;
  choose: (id: string) => void;
  close: () => void;
} {
  const [picked, setPicked] = useState<string | null>(null);
  const chosenId = picked !== null && ids.includes(picked) ? picked : (ids[0] ?? null);
  return { chosenId, choose: setPicked, close: () => setPicked(null) };
}

const styles = StyleSheet.create({
  detail: { flex: 1, minWidth: 0 },
  list: {
    borderRightColor: colors.borderSoft,
    borderRightWidth: 1,
    gap: spacing.md,
    width: listColumnWidth,
  },
  split: { flex: 1, flexDirection: "row" },
});

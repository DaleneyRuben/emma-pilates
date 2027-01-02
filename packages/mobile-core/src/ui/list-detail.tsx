import {
  NavigationContext,
  useNavigation,
  type NavigationProp,
  type ParamListBase,
} from "@react-navigation/native";
import { type ReactNode, useCallback, useContext, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { DetailPanelContext } from "./detail-panel-context";
import { ScreenFrameContext } from "./screen";
import { TitleLineSide, useTitleLineSides } from "./title-line";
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
  const split = useRef<View>(null);
  const titles = useTitleLineSides(split);
  return (
    <View ref={split} style={[styles.split, { marginHorizontal: -side }]} testID={testID}>
      <View style={[styles.list, { paddingHorizontal: side }]} testID={`${testID}-list`}>
        <TitleLineSide value={titles.list}>{list}</TitleLineSide>
      </View>
      <View style={styles.detail} testID={`${testID}-detail`}>
        <TitleLineSide value={titles.detail}>{detail}</TitleLineSide>
      </View>
    </View>
  );
}

/**
 * A phone screen drawn as the detail beside its list: the screen keeps its
 * own content and actions, its «back» (and any `goBack` or `popTo` it calls
 * after a decision) closes the panel instead of leaving the list, and its
 * header shows no back control. Every other move navigates from the list's stack.
 */
export function DetailPanel({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const parent = useNavigation<NavigationProp<ParamListBase>>();
  const navigation = useMemo(
    () =>
      ({
        ...parent,
        goBack: onClose,
        // `popTo` the list with a notice: the list stays, the panel closes.
        popTo: (...args: Parameters<NavigationProp<ParamListBase>["navigate"]>) => {
          onClose();
          (parent as unknown as { popTo: (...a: typeof args) => void }).popTo(...args);
        },
      }) as unknown as NavigationProp<ParamListBase>,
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
 * list. The item shown stays while it leaves the list (a decision refetches
 * the list before its confirmation shows), until `close` or a new `scope`
 * (another tab, day or filter); then the panel falls back to the first.
 * With `autoPick: false` nothing is shown until an item is tapped, and `close`
 * leaves the panel closed (E-D12aT's stretched list).
 */
export function useListDetail(
  ids: readonly string[],
  scope = "",
  { autoPick = true }: { autoPick?: boolean } = {},
): {
  chosenId: string | null;
  choose: (id: string) => void;
  close: () => void;
} {
  const [picked, setPicked] = useState<string | null>(null);
  // The item the panel last showed, in the scope it was shown in.
  const [shown, setShown] = useState<{ id: string | null; scope: string }>({ id: null, scope });
  const held = shown.scope === scope ? shown.id : null;
  const fallback = autoPick ? (ids[0] ?? null) : null;
  const chosenId = picked !== null && ids.includes(picked) ? picked : (held ?? fallback);
  if (shown.id !== chosenId || shown.scope !== scope) setShown({ id: chosenId, scope });
  const choose = useCallback((id: string) => {
    setPicked(id);
    setShown((current) => ({ ...current, id }));
  }, []);
  const close = useCallback(() => {
    setPicked(null);
    setShown((current) => ({ ...current, id: null }));
  }, []);
  return useMemo(() => ({ chosenId, choose, close }), [chosenId, choose, close]);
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

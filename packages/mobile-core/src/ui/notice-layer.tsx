import {
  createContext,
  type ReactNode,
  useContext,
  useId,
  useLayoutEffect,
  useSyncExternalStore,
} from "react";
import { StyleSheet, View } from "react-native";

import { useIsTablet } from "./tablet-layout";
import { spacing } from "./tokens";

/** The boards' width of a notice on a tablet (E-C20T, E-K08T). */
const tabletNoticeWidth = 460;

type Lifted = readonly { id: string; notice: ReactNode }[];

export type NoticeStore = {
  get: () => Lifted;
  put: (id: string, notice: ReactNode) => void;
  remove: (id: string) => void;
  subscribe: (listener: () => void) => () => void;
};

/** The notices a screen draws for the panels inside it. */
export function createNoticeStore(): NoticeStore {
  let lifted: Lifted = [];
  const listeners = new Set<() => void>();
  const change = (next: Lifted) => {
    lifted = next;
    listeners.forEach((listener) => listener());
  };
  return {
    get: () => lifted,
    put: (id, notice) =>
      change(
        lifted.some((item) => item.id === id)
          ? lifted.map((item) => (item.id === id ? { id, notice } : item))
          : [...lifted, { id, notice }],
      ),
    remove: (id) => change(lifted.filter((item) => item.id !== id)),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Set by a `Screen` nested in another one: the outer screen's store. */
export const OuterNoticesContext = createContext<NoticeStore | null>(null);

/**
 * Where a floating notice is drawn: in its own screen, or, from a panel beside
 * a list, in the screen around it. The panel ends above the tab bar and is
 * narrower, so a notice placed from its foot would float over its rows.
 */
export function NoticeLayer({ children }: { children: ReactNode }) {
  const outer = useContext(OuterNoticesContext);
  const id = useId();
  // Every render hands over the notice as it reads now.
  useLayoutEffect(() => outer?.put(id, children));
  useLayoutEffect(() => () => outer?.remove(id), [id, outer]);
  const tablet = useIsTablet();
  if (outer !== null) return null;
  // 05Tj: on a tablet's own screen too, 460 wide and centred, never side to side.
  return tablet ? <CentredNotice>{children}</CentredNotice> : children;
}

function CentredNotice({ children }: { children: ReactNode }) {
  return (
    <View pointerEvents="box-none" style={styles.layer} testID="notice-layer">
      <View pointerEvents="box-none" style={styles.column} testID="notice-column">
        {children}
      </View>
    </View>
  );
}

/** The outer screen's last child: its panels' notices, centred over its foot. */
export function LiftedNotices({ store }: { store: NoticeStore }) {
  const lifted = useSyncExternalStore(store.subscribe, store.get);
  return lifted.map(({ id, notice }) => <CentredNotice key={id}>{notice}</CentredNotice>);
}

// The notice keeps 16 at each side of whatever holds it.
const layerWidth = tabletNoticeWidth + 2 * spacing.lg;

const styles = StyleSheet.create({
  column: { flex: 1, width: layerWidth },
  // Side to side, not «left: 50%»: React Native reads a percentage inside the
  // screen's padding, which put the notice off centre by half of it.
  layer: {
    alignItems: "center",
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
});

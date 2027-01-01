import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { LayoutChangeEvent } from "react-native";

import { spacing } from "./tokens";

type Room = { height: number; setHeight: (height: number) => void };

const NoticeRoomContext = createContext<Room | null>(null);

/** Around a screen's content: how tall the notice over its foot is now (UI audit, STA-036). */
export function NoticeRoom({ children }: { children: ReactNode }) {
  const outer = useContext(NoticeRoomContext);
  const [height, setHeight] = useState(0);
  const own = useMemo(() => ({ height, setHeight }), [height]);
  // A panel's notice stands on the screen around it, over both columns.
  return <NoticeRoomContext.Provider value={outer ?? own}>{children}</NoticeRoomContext.Provider>;
}

/** What a scroll adds at its end so a notice covers none of it. */
export function useNoticeRoom(): number {
  const height = useContext(NoticeRoomContext)?.height ?? 0;
  return height === 0 ? 0 : height + spacing.lg;
}

/** For a floating notice: `onLayout` says its height; leaving gives the room back. */
export function useTakeNoticeRoom(): (event: LayoutChangeEvent) => void {
  const setHeight = useContext(NoticeRoomContext)?.setHeight;
  useEffect(() => () => setHeight?.(0), [setHeight]);
  return useCallback(
    (event: LayoutChangeEvent) => setHeight?.(event.nativeEvent.layout.height),
    [setHeight],
  );
}

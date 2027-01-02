import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import type { View } from "react-native";

type TitleLine = {
  listTop: number;
  setListTop: (top: number) => void;
  side: "detail" | "list";
  split: RefObject<View | null>;
};

const TitleLineContext = createContext<TitleLine | null>(null);

/** The two halves of a list with its detail, whose titles read on one line (UI audit, STB-005). */
export function useTitleLineSides(split: RefObject<View | null>) {
  const [listTop, setListTop] = useState(0);
  const side = (name: TitleLine["side"]) => ({ listTop, setListTop, side: name, split });
  return { detail: side("detail"), list: side("list") };
}

export function TitleLineSide({
  children,
  value: { listTop, setListTop, side, split },
}: {
  children: ReactNode;
  value: TitleLine;
}) {
  const value = useMemo(
    () => ({ listTop, setListTop, side, split }),
    [listTop, setListTop, side, split],
  );
  return <TitleLineContext.Provider value={value}>{children}</TitleLineContext.Provider>;
}

/**
 * For a header's title: in the list it says where it stands; in the detail,
 * `down` is how much lower it must start to meet the list's. A list without a
 * way back stands higher than its detail, which then stays where it is.
 * Positions only grow: a later layout may come with the content scrolled.
 */
export function useTitleLine() {
  const line = useContext(TitleLineContext);
  const ref = useRef<View>(null);
  const [top, setTop] = useState<number | null>(null);
  const down =
    line?.side === "detail" && top !== null ? Math.max(0, Math.round(line.listTop - top)) : 0;
  const onLayout = () => {
    const split = line?.split.current;
    if (line == null || !split || !ref.current) return;
    ref.current.measureLayout(
      split,
      (_x, y) => {
        if (line.side === "list") {
          if (y > line.listTop + 0.5) line.setListTop(y);
        } else {
          const natural = y - down;
          setTop((current) => (current === null || natural > current + 0.5 ? natural : current));
        }
      },
      () => undefined,
    );
  };
  return { down, onLayout: line === null ? undefined : onLayout, ref };
}

import { useState, type ReactNode, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { InColumnContext } from "./in-column-context";
import { MovableSlot } from "./movable-slot";
import { ownEvents } from "./own-events";

const own = (event: SyntheticEvent) => ownEvents.add(event.nativeEvent);

/**
 * A panel's content that outlives its frame (3-A12-03, 6-17): React keeps it
 * in one element, and that element moves between the column beside the list
 * and the panel over it. Changing the frame would otherwise mount the form
 * again and lose what was typed or uploaded.
 *
 * Render `kept` once, always in the same place, and `slot` in the frame on
 * screen. Another `contentKey` starts the content over.
 */
export function useMovableContent(
  content: ReactNode,
  contentKey: string,
  inColumn: boolean,
): { kept: ReactNode; slot: ReactNode } {
  const [host] = useState(() => {
    const element = document.createElement("div");
    element.className = "contents";
    return element;
  });
  return {
    kept:
      content === null
        ? null
        : createPortal(
            <InColumnContext value={inColumn}>
              <div
                className="contents"
                onPointerDownCapture={own}
                onFocusCapture={own}
              >
                {content}
              </div>
            </InColumnContext>,
            host,
            contentKey,
          ),
    slot: <MovableSlot host={host} />,
  };
}

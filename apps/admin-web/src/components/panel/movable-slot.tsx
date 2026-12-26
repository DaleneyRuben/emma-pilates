import { useLayoutEffect, useRef } from "react";

/** Where the movable content sits while this frame is on screen. */
export function MovableSlot({ host }: { host: HTMLElement }) {
  const place = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    place.current?.append(host);
    return () => host.remove();
  }, [host]);
  return <div ref={place} className="contents" />;
}

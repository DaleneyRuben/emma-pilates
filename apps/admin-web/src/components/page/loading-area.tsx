import {
  useId,
  useLayoutEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { cn } from "../../lib/cn";

/*
 * Follow-up 345 (RW-*-cargando, RW-marco-panel-cargando): while an area
 * loads, the rows it will become, in the soft rose; a closed card on the
 * laptop and flat between lines on the phone. Nothing is drawn for the first
 * 400 ms (WEB-045, `.carga-demora`), and the area is announced once with the
 * page's Spanish label.
 *
 * Only one is announced at a time: when two areas of a page load at once
 * (Informes › Dinero reads the accrued revenue and the report), the first
 * one mounted speaks. A list draws nothing until that one is gone; an area
 * with its own shapes still draws them.
 */
const shown: string[] = [];
const listeners = new Set<() => void>();
const notify = () => {
  for (const listener of listeners) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const firstShown = () => shown[0];

function useIsFirstLoader(id: string) {
  useLayoutEffect(() => {
    shown.push(id);
    notify();
    return () => {
      const index = shown.indexOf(id);
      if (index !== -1) shown.splice(index, 1);
      notify();
    };
  }, [id]);
  // Nothing until this area is registered: two areas mounting together
  // never paint two logos, even for one frame.
  return useSyncExternalStore(subscribe, firstShown, firstShown) === id;
}

const bar = "block shrink-0 bg-suave";

/** The rows alone, where the words beside them already say it loads. */
export function LoadingRows({ rows }: { rows: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex items-center gap-2.5 py-3">
          <span className={cn(bar, "size-12 rounded-full")} />
          <span className="flex flex-1 flex-col gap-[7px]">
            <span className={cn(bar, "h-3.5 w-[38%] rounded-[8px]")} />
            <span className={cn(bar, "h-3 w-[62%] rounded-[8px]")} />
          </span>
          <span className={cn(bar, "h-[22px] w-14 rounded-full")} />
        </div>
      ))}
    </>
  );
}

/** The rows in a list's frame: closed on the laptop, flat on the phone. */
export function LoadingList({ rows }: { rows: number }) {
  return (
    <div className="lineas-suaves [--linea-desde:58px] md:rounded-tarjeta md:border md:border-borde md:bg-superficie md:px-4">
      <LoadingRows rows={rows} />
    </div>
  );
}

export function LoadingArea({
  label,
  delayed,
  rows = 6,
  children,
}: {
  /** The Spanish status, e.g. «Cargando el horario…»; the rows are not read. */
  label: string;
  /** The 400 ms of nothing; the router's page switch waits itself. */
  delayed: boolean;
  rows?: number;
  /** The page's own shapes, where it does not become a list. */
  children?: ReactNode;
}) {
  const first = useIsFirstLoader(useId());
  if (!first && children === undefined) return null;
  return (
    <div {...(first ? { role: "status", "aria-label": label } : {})}>
      <div
        aria-hidden="true"
        data-slot="loading-rows"
        className={cn(delayed && "carga-demora")}
      >
        {children ?? <LoadingList rows={rows} />}
      </div>
    </div>
  );
}

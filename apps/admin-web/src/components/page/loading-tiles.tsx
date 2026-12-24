import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { LoadingArea, LoadingList } from "./loading-area";

const line = "block h-3 rounded-[8px] bg-suave";

const Card = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col gap-2 rounded-tarjeta border border-borde bg-superficie p-4">
    {children}
  </div>
);

/** Figures on their way: the cards they will become (345). */
export function LoadingTiles({
  children,
  count,
  rows = 0,
}: {
  /** The Spanish status, e.g. «Cargando el reporte…». */
  children: string;
  count: number;
  /** The rows of the list under the figures, where there is one. */
  rows?: number;
}) {
  return (
    <LoadingArea label={children} delayed>
      <div className="grid grid-cols-2 gap-2.5 md:auto-cols-fr md:grid-flow-col md:grid-cols-none md:gap-4">
        {Array.from({ length: count }, (_, tile) => (
          <Card key={tile}>
            <span className="block size-10 rounded-full bg-suave" />
            <span className="mt-3 block h-7 w-1/2 rounded-[8px] bg-suave" />
            <span className={cn(line, "w-[70%]")} />
          </Card>
        ))}
      </div>
      {rows === 0 ? null : (
        <div className="mt-5">
          <LoadingList rows={rows} />
        </div>
      )}
    </LoadingArea>
  );
}

/** Lists one under the other, each with its own rows (RW-equipos-cargando). */
export function LoadingLists({
  children,
  rows,
}: {
  children: string;
  rows: readonly number[];
}) {
  return (
    <LoadingArea label={children} delayed>
      <div className="flex flex-col gap-3.5">
        {rows.map((count, list) => (
          <LoadingList key={list} rows={count} />
        ))}
      </div>
    </LoadingArea>
  );
}

/** The rules on their way: each card with its list (RW-ajustes-reglas-cargando). */
export function LoadingRules({ children }: { children: string }) {
  return (
    <LoadingArea label={children} delayed>
      <div className="flex flex-col gap-3.5">
        {[0, 1].map((card) => (
          <div
            key={card}
            className="flex flex-col gap-3.5 rounded-tarjeta border border-borde bg-superficie p-5"
          >
            <span className={cn(line, "w-40")} />
            <span className={cn(line, "h-[22px] w-3/5")} />
            <span className={cn(line, "h-3.5 w-4/5")} />
            <span className="block h-11 w-full rounded-full bg-suave" />
            <LoadingList rows={3} />
          </div>
        ))}
      </div>
    </LoadingArea>
  );
}

/** The lines of a text on its way, inside the card that names it. */
export function LoadingLines({ children }: { children: string }) {
  return (
    <LoadingArea label={children} delayed>
      <div className="flex flex-col gap-2">
        {["w-[95%]", "w-4/5", "w-[88%]", "w-3/5"].map((width) => (
          <span key={width} className={cn(line, "h-3.5", width)} />
        ))}
      </div>
    </LoadingArea>
  );
}

/** A payment's panel on its way: what stands over its rows, then them. */
export function LoadingPayment({
  children,
  amount = false,
}: {
  children: string;
  /** The pink card with the amount (RW-pagos-revisar-cargando). */
  amount?: boolean;
}) {
  return (
    <LoadingArea label={children} delayed>
      <div className="flex flex-col gap-3.5">
        {amount ? (
          <div className="flex h-[150px] flex-col gap-2.5 rounded-panel bg-borde p-5">
            <span className={cn(line, "w-[120px]")} />
            <span className={cn(line, "h-[22px] w-[190px]")} />
            <span className={cn(line, "h-3.5 w-[150px]")} />
          </div>
        ) : (
          <span className={cn(line, "h-4 w-3/5")} />
        )}
        <LoadingList rows={3} />
      </div>
    </LoadingArea>
  );
}

/** Cards of a few lines on their way, two beside each other on the laptop. */
export function LoadingCards({
  children,
  count,
}: {
  children: string;
  count: number;
}) {
  return (
    <LoadingArea label={children} delayed>
      <div
        className={cn("grid gap-2.5 md:gap-4", count > 1 && "md:grid-cols-2")}
      >
        {Array.from({ length: count }, (_, card) => (
          <Card key={card}>
            <span className={cn(line, "h-3.5 w-[45%]")} />
            <span className={cn(line, "w-[90%]")} />
            <span className={cn(line, "w-[70%]")} />
            <span className={cn(line, "mt-2 h-6 w-16")} />
          </Card>
        ))}
      </div>
    </LoadingArea>
  );
}

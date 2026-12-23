import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { LoadingArea } from "./loading-area";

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
}: {
  /** The Spanish status, e.g. «Cargando el reporte…». */
  children: string;
  count: number;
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
            <span className={cn(line, "h-4 w-2/5")} />
            <span className={cn(line, "mt-1 w-full")} />
            <span className={cn(line, "w-4/5")} />
            <span className={cn(line, "mt-1 h-6 w-14")} />
          </Card>
        ))}
      </div>
    </LoadingArea>
  );
}

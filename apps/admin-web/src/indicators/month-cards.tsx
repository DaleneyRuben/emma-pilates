import type { MonthKpisDto } from "@pilates/api-contracts";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { formatBolivianos } from "../lib/money";
import {
  clientsWords,
  placesWords,
  renewalWords,
  type MonthWords,
} from "./month-words";

/** One dot for each; the words beside them say the same. */
function Dots({
  full,
  total,
  half = false,
  className,
}: {
  full: number;
  total: number;
  half?: boolean;
  className: string;
}) {
  return (
    <span aria-hidden="true" className={cn("grid w-full", className)}>
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          data-dot={
            index < full ? "full" : half && index === full ? "half" : "empty"
          }
          className={cn(
            "aspect-square rounded-full border-[1.5px]",
            index < full
              ? "border-primario bg-primario"
              : half && index === full
                ? "border-primario bg-linear-to-r from-primario from-50% to-transparent to-50%"
                : "border-borde-fuerte",
          )}
        />
      ))}
    </span>
  );
}

function Card({
  sign,
  lines,
}: {
  sign: ReactNode;
  lines: readonly [string, string];
}) {
  return (
    <li className="grid min-h-[98px] grid-cols-[112px_minmax(0,1fr)] items-center gap-[18px] rounded-tarjeta border border-borde bg-superficie px-[18px] py-4 text-texto min-[700px]:block min-[700px]:p-5 md:px-6 md:py-[22px]">
      <div className="flex items-center min-[700px]:h-[82px]">{sign}</div>
      <p className="tipo-titulo-fila min-[700px]:mt-[18px]">
        {lines[0]} <span className="min-[700px]:block">{lines[1]}</span>
      </p>
    </li>
  );
}

/** 9F: the month's three figures, as sentences. */
export function MonthCards({
  kpis,
  words,
}: {
  kpis: MonthKpisDto;
  words: MonthWords;
}) {
  const places = placesWords(kpis, words);
  const renewals = renewalWords(kpis, words);
  return (
    <ul
      aria-label="El mes en cifras"
      className="grid gap-2.5 min-[700px]:grid-cols-3 md:gap-3.5"
    >
      <Card
        sign={
          <Dots
            full={places.full}
            half={places.half}
            total={10}
            className="grid-cols-5 gap-[5px] min-[700px]:max-w-[200px] md:gap-[7px]"
          />
        }
        lines={places.lines}
      />
      <Card
        sign={<span className="tipo-cifra-grande">{kpis.activeClients}</span>}
        lines={clientsWords(kpis, words)}
      />
      <Card
        sign={
          renewals.figure === null ? (
            <Dots
              full={renewals.renewed}
              total={renewals.ended}
              className="grid-cols-9 gap-[5px] min-[700px]:max-w-[232px] md:gap-[7px]"
            />
          ) : (
            <span
              className={cn(
                "whitespace-nowrap",
                renewals.ended === 0
                  ? "tipo-cifra-grande"
                  : "tipo-cifra-grande",
              )}
            >
              {renewals.figure}
            </span>
          )
        }
        lines={renewals.lines}
      />
    </ul>
  );
}

/** 9F: what came in, and what is paid for days still to come. */
export function MonthMoney({
  cashCentavos,
  deferredCentavos,
  words: { current, when },
}: {
  cashCentavos: number;
  deferredCentavos: number;
  words: MonthWords;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-hero bg-destacado p-5 text-sobre-destacado min-[700px]:flex-row min-[700px]:items-center min-[700px]:gap-10 md:px-7 md:py-[26px]">
      <div>
        <p className="tipo-titulo-fila">{`Entró ${when}`}</p>
        <p className="tipo-cifra-grande whitespace-nowrap">
          {formatBolivianos(cashCentavos)}
        </p>
      </div>
      {deferredCentavos === 0 ? null : (
        <div className="border-t border-borde-fuerte pt-3.5 min-[700px]:border-t-0 min-[700px]:border-l min-[700px]:py-1 min-[700px]:pl-10">
          <p className="tipo-titulo-seccion">
            {formatBolivianos(deferredCentavos)}
          </p>
          <p className="max-w-[320px] tipo-titulo-fila">
            {current
              ? "ya te pagaron por días de plan que todavía faltan"
              : "ya te habían pagado por días de plan que todavía faltaban"}
          </p>
        </div>
      )}
    </div>
  );
}

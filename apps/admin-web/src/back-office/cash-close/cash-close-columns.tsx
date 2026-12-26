import { formatListDate } from "@pilates/api-contracts";
import type { CashDayDto } from "@pilates/api-contracts";
import { createColumnHelper } from "@tanstack/react-table";
import type { RowCard } from "../../components/table/list-row";
import { IconDisc } from "../../components/ui/icon-disc";
import { Lock } from "../../components/ui/icons";
import type { ComponentProps } from "react";
import { boliviaParts } from "../../lib/bolivia-time";
import { cn } from "../../lib/cn";
import { formatBolivianos } from "../../lib/money";
import { dayNote, isUnexplained } from "./cash-day-note";
import { DayStatus, UnexplainedPill } from "./cash-day-status";

const columns = createColumnHelper<CashDayDto>();

/**
 * Why a day's sales are not what was charged: a void returns no money, so it
 * stays in the day (owner decision 4), and a sale may come after the close.
 */
export const dayReasons = (day: CashDayDto): string[] => {
  const voided = day.voidedCashCentavos ?? 0;
  return [
    ...(voided > 0
      ? [`Ventas anuladas (efectivo en caja): ${formatBolivianos(voided)}`]
      : []),
    ...((day.close?.adjustmentCentavos ?? 0) === 0
      ? []
      : ["Una venta registrada después del cierre cambió las ventas del día."]),
  ];
};

const signed = (centavos: number): string =>
  centavos === 0
    ? formatBolivianos(0)
    : `${centavos > 0 ? "+" : "−"}${formatBolivianos(Math.abs(centavos))}`;

const expected = (day: CashDayDto) =>
  formatBolivianos(day.close?.expectedCentavos ?? day.cashSalesCentavos);
const counted = (day: CashDayDto) =>
  day.close === null ? "—" : formatBolivianos(day.close.countedCentavos);
const difference = (day: CashDayDto) =>
  day.close === null ? "—" : signed(day.close.differenceCentavos);
const adjustment = (day: CashDayDto) =>
  (day.close?.adjustmentCentavos ?? 0) === 0
    ? "—"
    : signed(day.close?.adjustmentCentavos ?? 0);
const closedBy = (day: CashDayDto) =>
  day.close === null
    ? "—"
    : `${day.close.closedByName} · ${boliviaParts(day.close.closedAt).time}`;

// AW151 (17B): a drawer that is short or over is in the red of an error.
export const cashDayRowProps = (day: CashDayDto): ComponentProps<"tr"> => {
  const difference = day.close?.differenceCentavos ?? 0;
  if (difference === 0) return {};
  // FIX-088: every row keeps the same ground; the Diferencia figure carries
  // the color.
  return {
    "data-difference": difference < 0 ? "short" : "over",
  } as ComponentProps<"tr">;
};

/** RW-caja: 20 px apart; rows until the last two columns have room. */
export const cashDayTemplate =
  "120px 120px 110px 100px 110px 90px minmax(0,1fr) minmax(0,1fr)";
export const cashDayRowsQuery = "(max-width: 1359px)";

const figure = { align: "right" } as const;

export const cashDayColumns = [
  columns.accessor("businessDate", {
    header: "Fecha",
    cell: ({ getValue }) => (
      <span className="tipo-compacto-500 tabular">
        {formatListDate(getValue())}
      </span>
    ),
  }),
  columns.accessor("status", {
    header: "Estado",
    cell: ({ row }) => <DayStatus day={row.original} />,
  }),
  columns.accessor(expected, {
    id: "expected",
    header: "Esperado",
    meta: figure,
  }),
  columns.accessor(counted, {
    id: "counted",
    header: "Contado",
    meta: figure,
  }),
  columns.accessor(difference, {
    id: "difference",
    header: "Diferencia",
    meta: figure,
    cell: ({ row, getValue }) => (
      <span
        className={cn(
          "tipo-compacto-500 tabular",
          (row.original.close?.differenceCentavos ?? 0) !== 0 && "text-peligro",
        )}
      >
        {getValue()}
      </span>
    ),
  }),
  columns.accessor(adjustment, {
    id: "adjustment",
    header: "Ajuste",
    meta: figure,
  }),
  columns.accessor(closedBy, { id: "closedBy", header: "Cerró" }),
  columns.accessor((day) => dayNote(day) ?? "—", {
    id: "note",
    header: "Nota",
    cell: ({ row, getValue }) =>
      isUnexplained(row.original) ? (
        <UnexplainedPill />
      ) : (
        <span className="break-words">{getValue()}</span>
      ),
  }),
];

/** RW-caja on the phone, and on a laptop too narrow for eight columns. */
export const cashDayCard = (day: CashDayDto): RowCard => {
  const note = dayNote(day);
  const after = [
    ...(day.close === null ? [] : [closedBy(day)]),
    ...(note === null ? [] : [note]),
    ...(adjustment(day) === "—" ? [] : [`ajuste ${adjustment(day)}`]),
  ];
  return {
    avatar: (
      <IconDisc>
        <Lock size={20} aria-hidden="true" />
      </IconDisc>
    ),
    title: formatListDate(day.businessDate),
    lines: [
      <span key="cifras" className="tabular">
        {`Esperado ${expected(day)} · contado ${counted(day)} · diferencia ${difference(day)}`}
      </span>,
      ...(after.length === 0 ? [] : [after.join(" · ")]),
    ],
    tagBeside: true,
    status: () =>
      isUnexplained(day) ? <UnexplainedPill /> : <DayStatus day={day} />,
  };
};

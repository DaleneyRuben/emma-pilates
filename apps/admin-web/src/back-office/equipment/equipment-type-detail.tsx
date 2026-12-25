import type { EquipmentDto, EquipmentStockDto } from "@pilates/api-contracts";
import { Pencil, Plus } from "../../components/ui/icons";
import { Button } from "../../components/ui/button";
import { StatusPill } from "../../components/ui/status-pill";
import { TextLink } from "../../components/ui/text-link";
import {
  holdingCount,
  pieceName,
  unitFaults,
  type TypeHolding,
} from "./equipment-format";

export type EquipmentAction =
  | { mode: "report" | "archive"; piece: EquipmentDto }
  | { mode: "add" | "edit"; holding: TypeHolding }
  | { mode: "damage" | "quantity"; stock: EquipmentStockDto };

export type OnAction = (action: EquipmentAction) => void;

function UnitRow({
  piece,
  onAction,
}: {
  piece: EquipmentDto;
  onAction: OnAction;
}) {
  const fault = unitFaults[piece.status];
  return (
    <li className="flex flex-wrap items-center gap-x-3.5 min-h-[60px] border-t border-borde px-3 py-1">
      <p className="min-w-[84px] flex-1 tipo-compacto-500 whitespace-nowrap">
        {pieceName(piece)}
      </p>
      {fault === null ? null : (
        <StatusPill tone={fault.tone}>{fault.label}</StatusPill>
      )}
      <span className="ml-auto flex gap-3.5">
        <TextLink onClick={() => onAction({ mode: "report", piece })}>
          Registrar falla
        </TextLink>
        <TextLink danger onClick={() => onAction({ mode: "archive", piece })}>
          Dar de baja
        </TextLink>
      </span>
    </li>
  );
}

function StockFigures({
  stock,
  onAction,
}: {
  stock: EquipmentStockDto;
  onAction: OnAction;
}) {
  const figures = [
    [stock.quantity, "en esta sucursal"],
    [stock.usable, stock.usable === 1 ? "se puede usar" : "se pueden usar"],
    [stock.damaged, stock.damaged === 1 ? "dañado" : "dañados"],
  ] as const;
  return (
    <div className="flex flex-col gap-2.5 border-t border-borde p-3">
      <ul className="grid grid-cols-3 gap-2">
        {figures.map(([count, label]) => (
          <li key={label} className="flex flex-col">
            <span className="tipo-titulo-seccion tabular">{count}</span>{" "}
            <span className="tipo-secundario">{label}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2.5">
        <Button
          variant="neutral"
          size="sm"
          disabled={stock.usable <= 0}
          onClick={() => onAction({ mode: "damage", stock })}
        >
          Registrar daño
        </Button>
        <Button
          variant="neutral"
          size="sm"
          onClick={() => onAction({ mode: "quantity", stock })}
        >
          Cambiar cantidad
        </Button>
      </div>
    </div>
  );
}

// FIX-091 (W10 A): what «Ver» opens in a type's card: its units or its
// stock, with every action the type's former section had.
export function TypeDetail({
  id,
  holding,
  canEditTypes,
  onAction,
}: {
  id: string;
  holding: TypeHolding;
  canEditTypes: boolean;
  onAction: OnAction;
}) {
  return (
    <section
      id={id}
      aria-label={`${holding.type.name} · ${holdingCount(holding)}`}
      className="flex flex-col"
    >
      {/* Under the name, past the 40 px disc. */}
      <div className="flex flex-wrap gap-2.5 pb-2.5 pl-[62px] empty:hidden">
        {holding.tracking === "unit" ? (
          <Button
            variant="neutral"
            size="sm"
            onClick={() => onAction({ mode: "add", holding })}
          >
            <Plus size={16} aria-hidden="true" />
            Agregar
          </Button>
        ) : null}
        {canEditTypes ? (
          <Button
            variant="neutral"
            size="sm"
            onClick={() => onAction({ mode: "edit", holding })}
          >
            <Pencil size={16} aria-hidden="true" />
            Editar tipo
          </Button>
        ) : null}
      </div>
      {holding.tracking === "quantity" ? (
        <StockFigures stock={holding.stock} onAction={onAction} />
      ) : holding.units.length === 0 ? (
        <p className="border-t border-borde px-3 py-2.5 tipo-compacto">
          Sin unidades en esta sucursal.
        </p>
      ) : (
        <ul>
          {holding.units.map((piece) => (
            <UnitRow key={piece.id} piece={piece} onAction={onAction} />
          ))}
        </ul>
      )}
    </section>
  );
}

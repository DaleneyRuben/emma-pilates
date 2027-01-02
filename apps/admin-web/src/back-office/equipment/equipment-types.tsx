import { Facts } from "../../components/ui/facts";
import { useId, useState } from "react";
import { IconDisc } from "../../components/ui/icon-disc";
import { Wrench } from "../../components/ui/icons";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { StatusPill } from "../../components/ui/status-pill";
import { TextLink } from "../../components/ui/text-link";
import {
  holdingSummary,
  plural,
  trackingLabel,
  type TypeHolding,
} from "./equipment-format";
import { TypeDetail, type OnAction } from "./equipment-type-detail";

function TypeCard({
  holding,
  canEditTypes,
  onAction,
}: {
  holding: TypeHolding;
  canEditTypes: boolean;
  onAction: OnAction;
}) {
  const detailId = useId();
  const [open, setOpen] = useState(false);
  const { type } = holding;
  const { total, working, faults } = holdingSummary(holding);
  return (
    <li className="overflow-hidden rounded-tarjeta border border-borde bg-superficie text-texto">
      <div className="flex items-center gap-2.5 p-3">
        <IconDisc>
          <Wrench size={20} aria-hidden="true" />
        </IconDisc>
        <div className="flex min-w-0 flex-1 flex-col break-words">
          <p className="tipo-titulo-fila">{type.name}</p>
          <p className="tipo-secundario tabular">
            <Facts>{`${trackingLabel[type.tracking]} · ${total} en total · ${working} funcionando`}</Facts>
          </p>
        </div>
        {/* Open, each unit says its own. */}
        {faults === 0 || open ? null : (
          <StatusPill tone="neutral">{`${faults} con falla`}</StatusPill>
        )}
        <TextLink
          aria-expanded={open}
          aria-controls={open ? detailId : undefined}
          onClick={() => setOpen(!open)}
        >
          {open ? "Ocultar" : "Ver"}
          <span className="sr-only">&nbsp;{type.name}</span>
        </TextLink>
      </div>
      {open ? (
        <TypeDetail
          id={detailId}
          holding={holding}
          canEditTypes={canEditTypes}
          onAction={onAction}
        />
      ) : null}
    </li>
  );
}

// FIX-091 (W10 A) and 345 (RW-equipos): one card per studio type with its
// counts; «Ver» opens the type's units or stock and their actions in place.
export function EquipmentTypes({
  holdings,
  canEditTypes,
  onAction,
}: {
  holdings: readonly TypeHolding[];
  canEditTypes: boolean;
  onAction: OnAction;
}) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2.5 text-texto">
        <h2 id={titleId} className="tipo-titulo-seccion">
          Equipos de la sucursal
        </h2>
        {holdings.length === 0 ? null : (
          <span className="tipo-compacto-500">
            {plural(holdings.length, "tipo", "tipos")}
          </span>
        )}
      </div>
      {holdings.length === 0 ? (
        <NeutralNotice icon="info" still>
          Todavía no hay tipos de equipo.
        </NeutralNotice>
      ) : (
        <ul className="flex flex-col gap-3">
          {holdings.map((holding) => (
            <TypeCard
              key={holding.type.id}
              holding={holding}
              canEditTypes={canEditTypes}
              onAction={onAction}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

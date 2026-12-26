import { formatListDate } from "@pilates/api-contracts";
import type { ReactNode } from "react";
import { ClassDrawing } from "../../components/ui/class-drawing";
import { boliviaParts } from "../../lib/bolivia-time";
import { ClientFileItem } from "./client-file-list";

/** One class of hers: its drawing, hour, type and day, trainer and Branch. */
export function ClassItem({
  item,
  status,
  onOpen,
}: {
  item: {
    classTypeName: string;
    startsAt: string;
    trainerName: string;
    branchName: string;
  };
  status?: ReactNode;
  onOpen?: () => void;
}) {
  return (
    <ClientFileItem
      lead={<ClassDrawing classTypeName={item.classTypeName} />}
      wideLead
      title={
        <span className="tipo-titulo-seccion tabular">
          {boliviaParts(item.startsAt).time}
        </span>
      }
      aside={status}
      onOpen={onOpen}
    >
      <span className="tipo-compacto-500">
        {item.classTypeName} · {formatListDate(item.startsAt)}
      </span>
      <span className="tipo-secundario">
        {item.trainerName} · Sucursal {item.branchName}
      </span>
    </ClientFileItem>
  );
}

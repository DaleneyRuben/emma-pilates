import {
  boliviaCivilDate,
  OutlinedButton,
  PrimaryButton,
  SheetHeading,
  Text,
} from "@pilates/mobile-core";

import { formatCivilDate } from "../home/home-format";

/**
 * Audit V01-5: she went back and chose another start day for the purchase she
 * has open. The other day needs a purchase of its own, so hers is closed first.
 */
export function StartDayQuestion({
  busy,
  chosen,
  kept,
  onChange,
  onKeep,
}: {
  busy: boolean;
  /** The day she has just chosen. */
  chosen: string;
  /** The day of the open purchase. */
  kept: string;
  onChange: () => void;
  onKeep: () => void;
}) {
  const today = boliviaCivilDate(new Date());
  const starting = (date: string) => (date === today ? "hoy" : `el ${formatCivilDate(date)}`);
  return (
    <>
      <SheetHeading>¿Qué día empieza tu plan?</SheetHeading>
      <Text variant="cuerpo">{`Ya tienes esta compra abierta y empieza ${starting(kept)}.`}</Text>
      <PrimaryButton busy={busy} label={`Empezar ${starting(chosen)}`} onPress={onChange} />
      <OutlinedButton disabled={busy} label={`Dejarlo para ${starting(kept)}`} onPress={onKeep} />
    </>
  );
}

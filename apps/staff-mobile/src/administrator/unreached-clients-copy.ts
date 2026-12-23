import { formatListDate, type UnreachedClientDto } from "@pilates/api-contracts";
import { boliviaCivilDate, formatTimeRange } from "@pilates/mobile-core";

import { firstNameOf } from "../coordinator/contact-list-copy";

// «Carla», «Carla y Rosa», «Carla, Rosa y Julia»; «e» before an «i» sound.
const joinNames = (names: string[]): string => {
  const last = names.at(-1) ?? "";
  if (names.length < 2) return last;
  const and = /^(i|í|hi(?!e))/i.test(last) ? "e" : "y";
  return `${names.slice(0, -1).join(", ")} ${and} ${last}`;
};

/**
 * Boards E7: what «Clase cancelada» says under its title. Up to three names,
 * then a count. It never says everybody was told: an older server does not
 * send `unreached`, and then only the returned classes are known.
 */
export const cancelledNote = (
  affected: number,
  unreached: readonly UnreachedClientDto[] | undefined,
): string | undefined => {
  if (affected === 0) return undefined;
  if (unreached === undefined || unreached.length === 0) return "Cada clienta recuperó su clase.";
  if (unreached.length > 3) {
    return `${unreached.length} clientas no reciben avisos en el teléfono. Escríbeles.`;
  }
  const names = joinNames(unreached.map(({ name }) => firstNameOf(name)));
  return unreached.length === 1
    ? `${names} no recibe avisos en el teléfono. Escríbele.`
    : `${names} no reciben avisos en el teléfono. Escríbeles.`;
};

/** Board TX7: the message that opens written in WhatsApp. */
export const cancelledClassMessage = (
  client: UnreachedClientDto,
  startsAt: string,
  now = new Date(),
): string => {
  const date = boliviaCivilDate(new Date(startsAt));
  const time = formatTimeRange(startsAt, startsAt).split(" – ")[0];
  const when =
    date === boliviaCivilDate(now)
      ? `de hoy, ${formatListDate(date)}, a las ${time}`
      : `del ${formatListDate(date)} a las ${time}`;
  const back = client.guest
    ? ". Tu clase de invitada sigue disponible."
    : " y ya está de vuelta en tu plan.";
  return `Hola, ${firstNameOf(client.name)}. Te escribimos de Emma Pilates Studio. Cancelamos la clase ${when}${back}`;
};

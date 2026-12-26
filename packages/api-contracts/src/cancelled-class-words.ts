import { formatDateTime, formatListDate } from "./display-format";
import type { UnreachedClientDto } from "./generated/models";

const firstName = (name: string): string =>
  name.trim().split(/\s+/)[0] ?? name;

/** «Carla, Rosa e Inés»: «y» turns into «e» before the same sound. */
export const joinNames = (names: string[]): string => {
  const last = names.at(-1) ?? "";
  if (names.length < 2) return last;
  const and = /^(i|í|hi(?!e))/i.test(last) ? "e" : "y";
  return `${names.slice(0, -1).join(", ")} ${and} ${last}`;
};

/**
 * Whom to write to after cancelling a class (idea 7, boards E7 and W7), or
 * null when every phone gets the notice. Up to three names, then a count.
 */
export const unreachedClientsNote = (
  clients: readonly Pick<UnreachedClientDto, "name">[],
): string | null => {
  if (clients.length === 0) return null;
  if (clients.length > 3) {
    return `${clients.length} clientas no reciben avisos en el teléfono. Escríbeles.`;
  }
  const names = joinNames(clients.map(({ name }) => firstName(name)));
  return clients.length === 1
    ? `${names} no recibe avisos en el teléfono. Escríbele.`
    : `${names} no reciben avisos en el teléfono. Escríbeles.`;
};

/** Board TX7: the message that opens written in WhatsApp. */
export const cancelledClassMessage = (
  client: Pick<UnreachedClientDto, "guest" | "name">,
  startsAt: string,
  now: Date = new Date(),
): string => {
  const day = formatListDate(startsAt);
  const time = formatDateTime(startsAt).split(" · ")[1] ?? "";
  const when =
    day === formatListDate(now)
      ? `de hoy, ${day}, a las ${time}`
      : `del ${day} a las ${time}`;
  const back = client.guest
    ? ". Tu clase de invitada sigue disponible."
    : " y ya está de vuelta en tu plan.";
  return `Hola, ${firstName(client.name)}. Te escribimos de Emma Pilates Studio. Cancelamos la clase ${when}${back}`;
};

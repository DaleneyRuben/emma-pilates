import { formatWait } from "../../auth/use-countdown";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { accountEmailLimitMessage } from "./staff-problems";
import type { EmailLimit } from "./use-email-limit";

const notices = {
  account: {
    message: accountEmailLimitMessage,
    waitLabel: "Podrás enviarlo en",
  },
  // AW24 «Reenvío limitado»: the recipient lane is full; the current link works.
  recipient: {
    message:
      "Ya enviamos un correo a esa dirección hace poco. El enlace vigente sigue sirviendo.",
    waitLabel: "Podrás reenviarlo en",
  },
} as const;

/**
 * Beside the button that asked (follow-up 345). In a Client's card the wait
 * has its own line under the notice (RW-clientas-ficha-reenvio-limitado).
 */
export function EmailLimitNotice({
  limit,
  apart = false,
}: {
  limit: EmailLimit;
  apart?: boolean;
}) {
  if (limit.seconds <= 0) return null;
  const { message, waitLabel } = notices[limit.lane];
  const wait = `${waitLabel} ${formatWait(limit.seconds)}.`;
  return apart ? (
    <>
      <NeutralNotice icon="clock">{message}</NeutralNotice>
      <p className="tipo-compacto-500">{wait}</p>
    </>
  ) : (
    <NeutralNotice icon="clock">{`${message} ${wait}`}</NeutralNotice>
  );
}

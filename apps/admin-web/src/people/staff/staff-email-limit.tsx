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

/** Beside the button that asked (follow-up 345). */
export function EmailLimitNotice({ limit }: { limit: EmailLimit }) {
  if (limit.seconds <= 0) return null;
  const { message, waitLabel } = notices[limit.lane];
  return (
    <NeutralNotice icon="clock">
      {`${message} ${waitLabel} ${formatWait(limit.seconds)}.`}
    </NeutralNotice>
  );
}

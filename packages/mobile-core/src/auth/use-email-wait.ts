import { useState } from "react";

import { useCountdown } from "./countdown";
import { type EmailRequestLog, type EmailWait, normalizedEmail } from "./email-request-log";

/**
 * V03-24: the wait of the address a form last tried to send. It belongs to
 * that address: another one in the field lifts it, the same one brings it back.
 */
export function useEmailWait(log: EmailRequestLog, email: string) {
  const [seconds, start] = useCountdown();
  const [held, setHeld] = useState<(Pick<EmailWait, "limit"> & { email: string }) | null>(null);

  return {
    /** Asked on the button's press; true when the address has to wait. */
    hold(): boolean {
      const wait = log.wait(email);
      if (wait === null) return false;
      setHeld({ email: normalizedEmail(email), limit: wait.limit });
      start(wait.seconds);
      return true;
    },
    wait:
      held !== null && seconds > 0 && held.email === normalizedEmail(email)
        ? { limit: held.limit, seconds }
        : null,
  };
}

import {
  Check,
  CircleAlert,
  CirclePause,
  Clock,
  Info,
  Lock,
  Star,
} from "./icons";
import type { ReactNode } from "react";

const glyphs = {
  alert: CircleAlert,
  check: Check,
  clock: Clock,
  info: Info,
  lock: Lock,
  pause: CirclePause,
  star: Star,
} as const;

/**
 * Follow-up 337i (owner's Option A): a blocked state says why once, in the
 * boards' «aviso»: a closed box with a fine line, radius 14 and an 18 px glyph in ink before the words. Red stays for a failure a retry fixes.
 */
export function NeutralNotice({
  children,
  icon,
  still = false,
}: {
  children: ReactNode;
  icon: keyof typeof glyphs;
  /** Part of the page at rest: read in its place, never announced. */
  still?: boolean;
}) {
  const Glyph = glyphs[icon];
  return (
    <p
      role={still ? undefined : "status"}
      data-notice="neutral"
      data-icon={icon}
      className="flex items-start gap-2 rounded-control border border-borde bg-superficie px-3 py-2.5 tipo-compacto text-texto"
    >
      <Glyph
        size={18}
        strokeWidth={1.7}
        aria-hidden="true"
        className="mt-px shrink-0"
      />
      <span className="min-w-0 flex-1">{children}</span>
    </p>
  );
}

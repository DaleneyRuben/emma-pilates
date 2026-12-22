import { Asterisk, Check, Clock, Info, Lock, Star } from "lucide-react";
import type { ReactNode } from "react";

const glyphs = {
  asterisk: Asterisk,
  check: Check,
  clock: Clock,
  info: Info,
  lock: Lock,
  star: Star,
} as const;

/**
 * Follow-up 337i (owner's Option A): a blocked state says why once, in the
 * boards' «aviso»: a closed box with a fine line, radius 14 and an 18 px glyph in ink before the words. Red stays for a failure a retry fixes.
 */
export function NeutralNotice({
  children,
  icon,
}: {
  children: ReactNode;
  icon: keyof typeof glyphs;
}) {
  const Glyph = glyphs[icon];
  return (
    <p
      role="status"
      data-notice="neutral"
      data-icon={icon}
      className="flex items-start gap-2 rounded-control bg-superficie px-3 py-2.5 tipo-compacto text-texto shadow-tarjeta"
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

import { Clock, Info } from "lucide-react";
import type { ReactNode } from "react";

const glyphs = { clock: Clock, info: Info } as const;

/**
 * Follow-up 337i (owner's Option A): a blocked state says why once, in the
 * boards' «aviso»: white (#FFFBFB) with no ring, radius 14, padding 10/12, an
 * 18 px glyph in ink before the words. Red stays for a failure a retry fixes.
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
      className="flex items-start gap-2 rounded-[14px] bg-superficie px-3 py-2.5 tipo-compacto text-texto"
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

/**
 * A field (follow-up 345): a fine Plomo line, radius 14. The line doubles in
 * Rosa profundo while it has the focus and in red while it is wrong; the
 * second pixel is an inner shadow, so nothing inside moves.
 */
export const fieldClass =
  "w-full rounded-control border border-texto bg-superficie px-3.5 tipo-cuerpo text-texto";

export const fieldStateClass =
  "focus-visible:border-primario focus-visible:shadow-[inset_0_0_0_1px_var(--color-primario)] disabled:opacity-40 aria-invalid:border-peligro aria-invalid:shadow-[inset_0_0_0_1px_var(--color-peligro)]";

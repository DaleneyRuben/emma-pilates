import { cn } from "../../lib/cn";

/** The studio's branch, only behind Inicio and the sign-in pages (345, P3). */
export function Leaf({ className }: { className?: string }) {
  return (
    <img
      src="/ilustraciones/rama.png"
      alt=""
      className={cn(
        "pointer-events-none absolute top-[30px] -right-5 w-[112px] md:top-[58px] md:-right-6 md:w-[150px]",
        className,
      )}
    />
  );
}

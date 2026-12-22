import { cn } from "../../lib/cn";

/**
 * The Brand Book's drawing of a class in its 48 px circle: the mat, or the
 * reformer for any other type.
 */
export function ClassDrawing({ classTypeName }: { classTypeName: string }) {
  const mat = /mat/i.test(classTypeName);
  return (
    <span className="relative size-12 shrink-0 overflow-hidden rounded-full bg-suave inset-ring inset-ring-borde">
      <img
        src={mat ? "/ilustraciones/cobra.png" : "/ilustraciones/reformer.png"}
        alt=""
        className={cn(
          "absolute top-1/2 left-1/2 max-w-none -translate-1/2",
          mat ? "w-[58px]" : "w-[62px]",
        )}
      />
    </span>
  );
}

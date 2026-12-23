import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { useIsNarrowViewport } from "../../shell/use-media-query";
import { Button } from "../ui/button";

/**
 * What else a form can do with its record, after «Guardar» (345): a link
 * beside it on the laptop and a small button under it on the phone.
 * `danger` ends something, in red.
 */
export function SecondAction({
  danger = false,
  busy,
  disabled,
  onClick,
  children,
}: {
  danger?: boolean;
  busy?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const narrow = useIsNarrowViewport();
  if (!narrow) {
    return (
      <Button
        variant="link"
        busy={busy}
        disabled={disabled}
        onClick={onClick}
        className={cn("ml-1 px-0", danger && "text-peligro")}
      >
        {children}
      </Button>
    );
  }
  return (
    <Button
      variant={danger ? "destructive" : "outline"}
      size="sm"
      busy={busy}
      disabled={disabled}
      onClick={onClick}
      className="self-start"
    >
      {children}
    </Button>
  );
}

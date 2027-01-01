import type { ReactNode } from "react";
import { Button } from "../ui/button";

/**
 * What else a form can do with its record, after «Guardar»: the same outlined
 * button in every form (owner, 1 Jan 2027). `danger` ends something, in red.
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
  return (
    <Button
      variant={danger ? "destructive" : "outline"}
      size="lg"
      busy={busy}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../ui/button";
import { PanelBlock } from "./summary-rows";

/**
 * A record's actions, together at its end (345): outlined buttons side by
 * side on the laptop, one under the other on the phone.
 */
export function ActionList({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <PanelBlock title={title}>
      <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-center">
        {children}
      </div>
    </PanelBlock>
  );
}

/** One action of an ActionList; the dialog it opens renders beside it. */
export function ActionButton({
  label,
  icon: Icon,
  ends = false,
  onClick,
  children,
}: {
  label: string;
  icon?: LucideIcon;
  /** It ends something, so it is red. */
  ends?: boolean;
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <>
      <Button variant={ends ? "destructive" : "secondary"} onClick={onClick}>
        {Icon === undefined ? null : <Icon aria-hidden="true" />}
        {label}
      </Button>
      {children}
    </>
  );
}

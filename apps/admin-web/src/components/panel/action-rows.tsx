import { type Icon } from "../ui/icons";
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
      <div className="flex flex-col gap-2 min-[700px]:gap-2.5 min-[700px]:flex-row min-[700px]:flex-wrap min-[700px]:items-center">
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
  icon?: Icon;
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

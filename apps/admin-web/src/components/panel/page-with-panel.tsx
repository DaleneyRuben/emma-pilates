import type { ReactNode } from "react";
import { tightViewportQuery } from "../../catalog/catalog-page";
import { cn } from "../../lib/cn";
import { useMediaQuery } from "../../shell/use-media-query";
import { DetailColumn } from "./detail-column";
import { SidePanel } from "./side-panel";
import { useColumnFocus } from "./use-column-focus";
import { useMovableContent } from "./use-movable-content";

const columns = {
  420: "grid-cols-[minmax(0,1fr)_420px]",
  440: "grid-cols-[minmax(0,1fr)_440px]",
  460: "grid-cols-[minmax(0,1fr)_460px]",
} as const;

export type OpenPanel = {
  /** Another panel is another key: its form starts over. */
  key: string;
  title: string;
  /** What it is about, under its title. */
  line?: string;
  content: ReactNode;
};

/**
 * A page that is not a catalog, with its panel (345, P1): beside it on a
 * wide window, over it on a narrower one. Closing gives the focus back to
 * what opened it (`opener`).
 */
export function PageWithPanel({
  panel,
  width,
  opener,
  onClose,
  children,
}: {
  panel: OpenPanel | null;
  width: keyof typeof columns;
  opener: Element | null;
  onClose: () => void;
  children: ReactNode;
}) {
  const roomy = !useMediaQuery(tightViewportQuery);
  const beside = roomy ? panel : null;
  const over = roomy ? null : panel;
  useColumnFocus(beside?.key, opener);
  const { kept, slot } = useMovableContent(
    panel?.content ?? null,
    panel?.key ?? "",
    roomy,
  );
  return (
    <>
      <div
        className={cn(
          "grid grid-cols-[minmax(0,1fr)] items-start gap-5",
          beside !== null && columns[width],
        )}
      >
        <div className="flex min-w-0 flex-col gap-5">{children}</div>
        {beside === null ? null : (
          <DetailColumn
            key={beside.key}
            title={beside.title}
            head={{ line: beside.line }}
            onClose={onClose}
          >
            {slot}
          </DetailColumn>
        )}
      </div>
      <SidePanel
        open={over !== null}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        title={over?.title ?? ""}
        description={over?.line}
      >
        {slot}
      </SidePanel>
      {kept}
    </>
  );
}

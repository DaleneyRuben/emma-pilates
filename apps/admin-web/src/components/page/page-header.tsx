import { Facts } from "../ui/facts";
import { useContext, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { PageTabsContext } from "./page-tabs-context";

// Follow-up 345: the page's title in Oranienbaum on the page's own ground,
// its line under it and its actions on the right (under it on the phone);
// below, the views of the destination. The title names the page the menu
// opens, so a screen reader hears where it landed.
export function PageHeader({
  title,
  eyebrow,
  subtitle,
  actions,
}: {
  title: string;
  /** A line over the title: the day on Inicio. */
  eyebrow?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  const tabs = useContext(PageTabsContext);
  return (
    <div className="flex flex-col gap-2 md:gap-4">
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-4">
        <div
          className={cn(
            "flex min-w-0 flex-col gap-1.5 md:min-w-[240px] md:flex-1",
            // The day over the greeting (RW-inicio-cel).
            eyebrow !== undefined && "max-md:gap-3",
          )}
        >
          {eyebrow === undefined ? null : (
            <p className="tipo-compacto-500 text-texto">{eyebrow}</p>
          )}
          <h1 className="tipo-titulo-pagina text-texto">{title}</h1>
          {subtitle === undefined ? null : (
            <p className="tipo-compacto text-texto">
              <Facts>{subtitle}</Facts>
            </p>
          )}
        </div>
        {actions === undefined ? null : (
          <div className="flex flex-wrap items-center gap-2.5 max-[699.98px]:[&>.bg-primario]:w-full">
            {actions}
          </div>
        )}
      </div>
      {tabs}
    </div>
  );
}

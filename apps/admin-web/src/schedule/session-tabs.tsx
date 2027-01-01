import type { KeyboardEvent, ReactNode } from "react";
import {
  segmentClass,
  segmentCurrentClass,
  segmentedBarClass,
} from "../components/ui/segmented";
import { useChosenInView } from "../components/ui/use-chosen-in-view";
import { cn } from "../lib/cn";

export type SessionTab = "reservas" | "editar" | "serie";

const sessionTabId = (base: string, tab: SessionTab) => `${base}-tab-${tab}`;
const sessionTabPanelId = (base: string, tab: SessionTab) =>
  `${base}-panel-${tab}`;

// FIX-091 (W1, Editar clase A): the class panel's tabs as the selector, the
// chosen one solid Rosa profundo. Arrow keys move between them (WAI-ARIA).
export function SessionTabs({
  tabs,
  value,
  onChange,
  idBase,
}: {
  tabs: readonly { value: SessionTab; label: string }[];
  value: SessionTab;
  onChange: (tab: SessionTab) => void;
  idBase: string;
}) {
  const { fadeClass, ...bar } = useChosenInView(
    value,
    tabs.map((tab) => tab.label).join(),
  );
  const move = (event: KeyboardEvent, index: number) => {
    const step =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length];
    if (next === undefined) return;
    onChange(next.value);
    document.getElementById(sessionTabId(idBase, next.value))?.focus();
  };

  return (
    <div
      {...bar}
      role="tablist"
      aria-label="Clase"
      className={cn(segmentedBarClass, "gap-0", fadeClass)}
    >
      {tabs.map((tab, index) => {
        const selected = tab.value === value;
        return (
          <button
            key={tab.value}
            id={sessionTabId(idBase, tab.value)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={sessionTabPanelId(idBase, tab.value)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.value)}
            onKeyDown={(event) => move(event, index)}
            className={cn(
              segmentClass,
              "px-2",
              selected && segmentCurrentClass,
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function SessionTabPanel({
  tab,
  idBase,
  children,
}: {
  tab: SessionTab;
  idBase: string;
  children: ReactNode;
}) {
  return (
    <div
      role="tabpanel"
      id={sessionTabPanelId(idBase, tab)}
      aria-labelledby={sessionTabId(idBase, tab)}
      className="flex flex-col gap-3 md:gap-3.5"
    >
      {children}
    </div>
  );
}

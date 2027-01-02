import { Link } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  CircleAlert,
  MapPin,
} from "../../components/ui/icons";
import {
  useId,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { IconDisc } from "../../components/ui/icon-disc";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHandle,
  SheetTitle,
  SheetTrigger,
} from "../../components/ui/sheet";
import { TextLink } from "../../components/ui/text-link";
import { cn } from "../../lib/cn";
import { useAdminRole } from "../../session/admin-role";
import { pillClass } from "../pill";
import { useIsNarrowViewport } from "../use-media-query";
import type { Branch } from "./branch-context";
import { useBranchSelection } from "./use-branch-selection";

// A listbox with a roving tabindex: Tab reaches the selected Branch, the
// arrow keys (and Home/End) move between the options, Enter or Space choose.
function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const options = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'),
  );
  const current = options.indexOf(document.activeElement as HTMLButtonElement);
  const last = options.length - 1;
  const next: Record<string, number> = {
    ArrowDown: current >= last ? 0 : current + 1,
    ArrowUp: current <= 0 ? last : current - 1,
    Home: 0,
    End: last,
  };
  const target = next[event.key];
  if (target === undefined || options.length === 0) return;
  event.preventDefault();
  options[target]?.focus();
}

// AW34: the shell's Branch cell. One Branch always; "Todas las sucursales"
// exists only inside the report's own selector (AW16).
function BranchRows({
  title,
  labelId,
  onDone,
}: {
  /** The "Sucursal" label: a plain line in the popover, the sheet's title. */
  title: ReactNode;
  labelId: string;
  onDone: () => void;
}) {
  const { branches, status, selectedBranch, selectBranch } =
    useBranchSelection();
  const role = useAdminRole();

  const choose = (branch: Branch) => {
    selectBranch(branch.id);
    onDone();
  };

  return (
    <div className="flex flex-col">
      {title}
      {branches.length === 0 ? (
        status === "error" ? (
          <p
            role="alert"
            className="flex items-start gap-2 px-2 py-3 tipo-compacto text-peligro"
          >
            <CircleAlert
              size={18}
              aria-hidden="true"
              className="mt-px shrink-0"
            />
            No pudimos cargar las sucursales. Inténtalo de nuevo.
          </p>
        ) : status === "pending" ? (
          <div role="status" className="flex flex-col gap-2 px-2 py-3">
            <span className="tipo-compacto">Cargando sucursales…</span>
            <span
              aria-hidden="true"
              className="h-3.5 w-4/5 rounded-[8px] bg-suave"
            />
            <span
              aria-hidden="true"
              className="h-3.5 w-3/5 rounded-[8px] bg-suave"
            />
          </div>
        ) : (
          <div className="flex flex-col gap-0.5 px-2 py-3">
            <span className="tipo-compacto-500">Sin sucursal</span>
            <p className="tipo-compacto">Todavía no hay sucursales activas.</p>
          </div>
        )
      ) : null}
      <div
        role="listbox"
        aria-labelledby={labelId}
        onKeyDown={moveFocus}
        className="flex flex-col gap-1"
      >
        {branches.map((branch) => {
          const selected = branch.id === selectedBranch?.id;
          return (
            <button
              key={branch.id}
              type="button"
              role="option"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => choose(branch)}
              className={cn(
                "flex min-h-12 items-center gap-2.5 rounded-[16px] p-3 text-left hover:bg-superficie-hundida focus-visible:shadow-foco",
                selected &&
                  "m-1 bg-primario text-sobre-primario hover:bg-primario focus-visible:shadow-foco-solido",
              )}
            >
              <IconDisc className="text-texto">
                <MapPin size={20} aria-hidden="true" />
              </IconDisc>
              <span className="flex min-w-0 flex-1 flex-col gap-px">
                <span className="truncate tipo-titulo-fila">{branch.name}</span>
                <span className="truncate tipo-secundario">
                  {branch.address}
                </span>
              </span>
              {selected ? <Check size={18} aria-hidden="true" /> : null}
            </button>
          );
        })}
      </div>
      {/* Only the Administrator opens Sucursales. */}
      {role === "administrator" ? (
        <TextLink asChild className="mt-1 self-start px-2">
          <Link to="/ajustes/sucursales" onClick={onDone}>
            Gestionar sucursales
          </Link>
        </TextLink>
      ) : null}
    </div>
  );
}

type BranchTriggerProps = ComponentProps<"button"> & {
  open: boolean;
  branch?: Branch;
  compact: boolean;
};

// Radix Slot merges the trigger props (ref, aria-expanded, handlers) into
// this element, so everything it passes must reach the button.
function BranchTrigger({
  open,
  branch,
  compact,
  className,
  ...props
}: BranchTriggerProps) {
  const name =
    branch === undefined ? "Sin sucursal" : `Sucursal ${branch.name}`;
  return (
    <button
      type="button"
      aria-label={name}
      className={cn(
        pillClass,
        "min-w-0 shrink",
        // It gives way before the studio's name does.
        compact &&
          "min-w-11 shrink-999 justify-center gap-1.5 px-3 tipo-boton-chico",
        className,
      )}
      {...props}
    >
      <MapPin size={16} aria-hidden="true" className="shrink-0" />
      {compact && branch === undefined ? null : (
        <span className={cn("truncate", compact && "max-[374.98px]:hidden")}>
          {compact ? branch?.name : name}
        </span>
      )}
      {compact ? null : (
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={cn("shrink-0 transition-transform", open && "rotate-180")}
        />
      )}
    </button>
  );
}

/**
 * `compact`: the phone's small pill, the Branch's name alone; the glyph alone
 * without a Branch or where the name has no room.
 */
export function BranchSelector({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const labelId = useId();
  const narrow = useIsNarrowViewport();
  const { selectedBranch } = useBranchSelection();
  const close = () => setOpen(false);
  const trigger = (
    <BranchTrigger open={open} branch={selectedBranch} compact={compact} />
  );

  if (narrow) {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>{trigger}</SheetTrigger>
        <SheetContent
          side="bottom"
          data-side="bottom"
          aria-labelledby={labelId}
          aria-describedby={undefined}
        >
          <SheetHandle />
          <BranchRows
            title={
              <SheetTitle id={labelId} className="pb-3">
                Sucursal
              </SheetTitle>
            }
            labelId={labelId}
            onDone={close}
          />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="end"
        aria-labelledby={labelId}
        className="w-[320px] p-2"
      >
        <BranchRows
          title={
            <p id={labelId} className="px-2 pt-2.5 pb-1.5 tipo-titulo-seccion">
              Sucursal
            </p>
          }
          labelId={labelId}
          onDone={close}
        />
      </PopoverContent>
    </Popover>
  );
}

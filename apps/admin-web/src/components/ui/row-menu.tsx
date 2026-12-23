import { Ellipsis, type Icon } from "./icons";
import { DropdownMenu } from "radix-ui";

export type RowMenuItem = {
  label: string;
  icon?: Icon;
  onSelect: () => void;
  /** It ends something («Anular venta»): red. */
  danger?: boolean;
};

/**
 * FIX-091 (W3 B, W4 B): a table row's secondary actions behind «⋯», so the
 * row itself stays clean. Draws nothing when the row has no action.
 */
export function RowMenu({
  label,
  items,
}: {
  /** The trigger's accessible name, naming the row («Acciones de …»). */
  label: string;
  items: readonly RowMenuItem[];
}) {
  if (items.length === 0) return null;
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        aria-label={label}
        onClick={(event) => event.stopPropagation()}
        className="inline-flex size-[44px] items-center justify-center rounded-full hover:bg-suave/35 focus-visible:shadow-foco"
      >
        <Ellipsis aria-hidden className="size-5" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          onClick={(event) => event.stopPropagation()}
          className="z-50 min-w-[240px] rounded-tarjeta border border-borde bg-superficie p-1.5 text-texto shadow-popover"
        >
          {items.map(({ icon: Glyph, ...item }) => (
            <DropdownMenu.Item
              key={item.label}
              onSelect={item.onSelect}
              className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-[12px] px-3 tipo-compacto-500 outline-none data-highlighted:bg-superficie-hundida data-[peligro]:text-peligro"
              data-peligro={item.danger ? "" : undefined}
            >
              {Glyph === undefined ? null : (
                <Glyph size={18} aria-hidden="true" />
              )}
              {item.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

import { MoreHorizontal } from "lucide-react";
import { DropdownMenu } from "radix-ui";

export type RowMenuItem = {
  label: string;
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
        className="inline-flex size-[44px] items-center justify-center rounded-full text-texto hover:bg-superficie-hundida focus-visible:shadow-foco"
      >
        <MoreHorizontal aria-hidden className="size-5" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          onClick={(event) => event.stopPropagation()}
          className="z-50 min-w-[200px] rounded-tarjeta bg-superficie p-2 text-texto shadow-popover"
        >
          {items.map((item) => (
            <DropdownMenu.Item
              key={item.label}
              onSelect={item.onSelect}
              className="flex min-h-[44px] cursor-pointer items-center rounded-[12px] px-3 tipo-compacto-500 outline-none data-highlighted:bg-superficie-hundida data-[peligro]:text-peligro"
              data-peligro={item.danger ? "" : undefined}
            >
              {item.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

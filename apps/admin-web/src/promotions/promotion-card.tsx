import type { AdminPromotionDto } from "@pilates/api-contracts";
import type { KeyboardEvent, PointerEvent, Ref } from "react";
import { Grip } from "../components/ui/icons";
import { StatusPill } from "../components/ui/status-pill";
import { cn } from "../lib/cn";
import {
  formatDisplayWindow,
  imageUrlFor,
  statePills,
} from "./promotion-format";

export type CardState = {
  dragging: boolean;
  dimmed: boolean;
  /** How far the pointer has carried the lifted card. */
  offsetY: number;
};

export type HandleState = {
  grabbed: boolean;
  describedBy: string;
  onPointerDown: (event: PointerEvent<HTMLButtonElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
};

/**
 * AW17 card (RW-promos): the carousel position and a six-dot handle to move
 * it (follow-up 39), the 16:9 thumbnail (read from the private route with
 * the session cookie, never cached), the headline and window, and the
 * derived state. On the phone the position and the state go under the rest.
 */
export function PromotionCard({
  promotion,
  position,
  onOpen,
  cardRef,
  card,
  handle,
}: {
  promotion: AdminPromotionDto;
  position: number;
  onOpen: () => void;
  /** Lets the list measure the card while another one is dragged. */
  cardRef: Ref<HTMLElement>;
  card: CardState;
  handle: HandleState;
}) {
  const pill =
    promotion.state === "archived" ? undefined : statePills[promotion.state];

  return (
    <article
      ref={cardRef}
      aria-label={promotion.headline}
      data-promotion-id={promotion.id}
      data-dragging={card.dragging ? "true" : undefined}
      data-dimmed={card.dimmed ? "true" : undefined}
      onClick={(event) => {
        // Where the focus comes back to when the panel closes.
        event.currentTarget
          .querySelector<HTMLElement>("[data-headline]")
          ?.focus();
        onOpen();
      }}
      style={
        card.offsetY === 0
          ? undefined
          : { transform: `translateY(${card.offsetY}px) rotate(-1.2deg)` }
      }
      className={cn(
        "relative grid cursor-pointer grid-cols-[96px_minmax(0,1fr)_44px] items-center gap-x-2.5 gap-y-2 rounded-tarjeta border border-borde bg-superficie p-3 text-texto hover:bg-superficie-hundida md:flex md:gap-3 md:py-2.5",
        card.dragging && "z-10 shadow-barra",
        // Follow-up 285: no opacity on text (rule 5); while another card is
        // carried, the rest step back to the soft ground with full ink.
        card.dimmed && "bg-suave hover:bg-suave",
      )}
    >
      {promotion.image === null || promotion.image === undefined ? (
        <span className="flex aspect-video w-24 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] border-dashed border-borde-fuerte bg-superficie-hundida tipo-pastilla md:order-3 md:w-28">
          Sin imagen
        </span>
      ) : (
        <img
          key={promotion.image.imageAssetId}
          src={imageUrlFor(
            promotion.image.thumbnailUrl,
            promotion.image.imageAssetId,
          )}
          alt=""
          width={112}
          height={63}
          className="aspect-video w-24 shrink-0 rounded-[12px] bg-suave object-cover md:order-3 md:w-28"
        />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 md:order-4">
        <button
          type="button"
          data-headline=""
          onClick={(event) => {
            event.stopPropagation();
            onOpen();
          }}
          className="line-clamp-2 rounded-[6px] text-left break-words tipo-titulo-fila focus-visible:shadow-foco md:line-clamp-1"
        >
          {promotion.headline}
        </button>
        <span className="tipo-secundario tabular">
          {formatDisplayWindow(
            promotion.displayStartsOn,
            promotion.displayEndsOn,
          )}
        </span>
      </span>
      <button
        type="button"
        aria-label={`Mover ${promotion.headline}`}
        aria-pressed={handle.grabbed}
        aria-describedby={handle.describedBy}
        onPointerDown={handle.onPointerDown}
        onKeyDown={handle.onKeyDown}
        onClick={(event) => event.stopPropagation()}
        className={cn(
          "flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-[12px] focus-visible:shadow-foco active:cursor-grabbing md:order-1",
          handle.grabbed && "bg-suave",
        )}
      >
        <Grip size={18} aria-hidden="true" />
      </button>
      <span className="tipo-pastilla md:sr-only">Posición {position}</span>
      <span
        aria-hidden="true"
        className="hidden size-7 shrink-0 items-center justify-center rounded-full bg-suave tipo-pastilla tabular md:order-2 md:inline-flex"
      >
        {position}
      </span>
      {pill === undefined ? null : (
        <span className="col-span-2 flex justify-end md:order-5">
          <StatusPill tone={pill.tone}>{pill.label}</StatusPill>
        </span>
      )}
    </article>
  );
}

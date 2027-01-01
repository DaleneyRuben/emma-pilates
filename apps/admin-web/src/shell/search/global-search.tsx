import type { AdminClientDto } from "@pilates/api-contracts";
import { useNavigate } from "@tanstack/react-router";
import { CircleAlert, Search, X } from "../../components/ui/icons";
import { useEffect, useId, useRef, useState } from "react";
import { LoadingRows } from "../../components/page/loading-area";
import { cn } from "../../lib/cn";
import { ClientResult } from "./client-result";
import { useClientMatches } from "./use-client-matches";

type Result =
  { kind: "client"; client: AdminClientDto } | { kind: "all"; words: string };

/**
 * The search for a Clienta, Ctrl K (FIX-091, W9 B): her matches answer while
 * typing and open her file; the last result lists every match in Clientas.
 * On the laptop the pill opens into a panel over the veiled page; on the
 * phone it fills its own screen (`screen`), whose way back closes it.
 */
export function GlobalSearch({
  screen = false,
  onDone,
}: {
  screen?: boolean;
  onDone?: () => void;
}) {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const words = query.trim();
  const matches = useClientMatches(words);

  const results: Result[] =
    matches.clients.length === 0
      ? []
      : [
          ...matches.clients.map((client) => ({
            kind: "client" as const,
            client,
          })),
          { kind: "all", words },
        ];
  const current = Math.min(active, Math.max(results.length - 1, 0));

  useEffect(() => {
    const focusOnCtrlK = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
    };
    document.addEventListener("keydown", focusOnCtrlK);
    return () => document.removeEventListener("keydown", focusOnCtrlK);
  }, []);

  const close = () => {
    setQuery("");
    setActive(0);
  };
  const choose = (result: Result) => {
    close();
    onDone?.();
    if (result.kind === "all") {
      void navigate({ to: "/clientas", search: { q: result.words } });
    } else {
      // Searched by her email, so Clientas lists her and opens her file
      // (walkthrough finding 88).
      void navigate({
        to: "/clientas",
        search: { q: result.client.email, cliente: result.client.id },
      });
    }
  };
  const optionId = (index: number) => `${listId}-${index}`;
  const open = results.length > 0;
  const boxed = screen || words !== "";
  const waiting = words !== "" && !open && !matches.failed && !matches.settled;

  const field = (
    <label
      className={cn(
        "flex items-center gap-2.5 bg-superficie",
        boxed
          ? "h-12 rounded-control px-3 inset-ring-2 inset-ring-primario"
          : "h-11 rounded-full border border-borde-fuerte pr-2 pl-4 focus-within:shadow-foco",
      )}
    >
      <Search size={18} aria-hidden="true" className="shrink-0" />
      <input
        ref={input}
        data-slot="search"
        role="combobox"
        aria-label="Buscar una clienta"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open ? optionId(current) : undefined}
        placeholder={screen ? undefined : "Buscar una clienta"}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onBlur={screen ? undefined : close}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !screen) {
            close();
          } else if (open && event.key === "ArrowDown") {
            event.preventDefault();
            setActive((current + 1) % results.length);
          } else if (open && event.key === "ArrowUp") {
            event.preventDefault();
            setActive((current - 1 + results.length) % results.length);
          } else if (words !== "" && event.key === "Enter") {
            event.preventDefault();
            // Before the matches answer these words (none yet, or older
            // ones), Enter lists every match instead of opening a Clienta.
            const result =
              open && matches.settled
                ? results[current]
                : ({ kind: "all", words } as const);
            if (result !== undefined) choose(result);
          }
        }}
        className={cn(
          "min-w-0 flex-1 bg-transparent outline-none focus-visible:shadow-none",
          boxed ? "tipo-campo" : "tipo-compacto",
        )}
      />
      {query !== "" ? (
        <button
          type="button"
          aria-label="Borrar la búsqueda"
          // The input keeps focus.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            close();
            input.current?.focus();
          }}
          className="-mr-3 inline-flex size-11 items-center justify-center rounded-full focus-visible:shadow-foco"
        >
          <X size={18} aria-hidden="true" />
        </button>
      ) : screen ? null : (
        <kbd className="pointer-coarse:hidden inline-flex rounded-[8px] border border-borde px-2 py-[3px] tipo-pastilla">
          Ctrl K
        </kbd>
      )}
    </label>
  );

  const answers = (
    <>
      {matches.failed && words !== "" ? (
        <p
          role="status"
          className="flex items-start gap-2 px-2 py-4 tipo-compacto text-peligro"
        >
          <CircleAlert
            size={18}
            aria-hidden="true"
            className="mt-px shrink-0"
          />
          No pudimos buscar. Inténtalo de nuevo.
        </p>
      ) : open ? (
        <>
          <p
            className={cn("tipo-titulo-seccion", !screen && "px-2 pt-2.5 pb-1")}
          >
            Clientas
          </p>
          <ul
            id={listId}
            role="listbox"
            aria-label="Clientas"
            className={cn(
              "flex flex-col",
              screen && "lineas-suaves [--linea-desde:50px]",
            )}
          >
            {results.map((result, index) => (
              <li
                key={result.kind === "client" ? result.client.id : "all"}
                id={optionId(index)}
                role="option"
                aria-selected={index === current}
                // The input keeps focus, so its blur does not close the
                // list before the click lands.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(result)}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5",
                  result.kind === "client"
                    ? screen
                      ? "py-2.5"
                      : "min-h-12 rounded-control px-2 py-1"
                    : cn(
                        "min-h-11 tipo-enlace text-primario",
                        // Not one more Clienta: no line over it on the phone.
                        screen
                          ? "bg-none!"
                          : "mx-2 mt-1.5 border-t border-borde",
                      ),
                  index === current && !screen && "bg-superficie-hundida",
                )}
              >
                {result.kind === "client" ? (
                  <ClientResult client={result.client} />
                ) : (
                  `Ver todas las clientas con «${result.words}»`
                )}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className={"flex flex-col gap-1 px-2 py-4"}>
          <p className="tipo-compacto">
            Busca clientas por nombre, celular o correo
          </p>
          {words === "" ? null : (
            <p
              role="status"
              className="flex items-center gap-2 tipo-compacto-500"
            >
              {waiting ? (
                <span
                  aria-hidden="true"
                  className="size-4 animate-[spin_0.9s_linear_infinite] rounded-full border-2 border-borde border-t-primario"
                />
              ) : null}
              {waiting ? "Buscando…" : `Ninguna clienta con «${words}»`}
            </p>
          )}
          {waiting ? (
            <div className="px-4">
              <LoadingRows rows={2} />
            </div>
          ) : null}
        </div>
      )}
    </>
  );

  if (screen) {
    return (
      <div className="flex flex-col gap-3">
        {field}
        {answers}
      </div>
    );
  }
  return (
    <>
      {boxed ? (
        <div aria-hidden="true" className="fixed inset-0 z-40 bg-primario/18" />
      ) : null}
      <div className="relative h-11 w-[360px] min-w-0">
        <div
          className={cn(
            boxed &&
              "absolute -top-1.5 left-0 z-50 flex w-[560px] max-w-[calc(100vw-332px)] flex-col rounded-tarjeta bg-superficie p-2 shadow-popover",
          )}
        >
          {field}
          {boxed ? answers : null}
        </div>
      </div>
    </>
  );
}

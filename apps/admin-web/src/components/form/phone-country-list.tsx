import { Check, Search } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { cn } from "../../lib/cn";
import {
  frequentPhoneCountries,
  phoneCountries,
  searchPhoneCountries,
  type PhoneCountry,
} from "../../lib/phone-number";

const sectionClass = "px-3 pt-2.5 pb-0.5 tipo-etiqueta text-texto";

// The arrow keys move from the search into the options and between them
// (Home/End jump); Enter or Space choose, as in the Branch selector.
function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const options = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'),
  );
  const current = options.indexOf(document.activeElement as HTMLButtonElement);
  const last = options.length - 1;
  const next: Record<string, number> = {
    ArrowDown: current >= last ? 0 : current + 1,
    ArrowUp: current <= 0 ? last : current - 1,
    ...(current === -1 ? {} : { Home: 0, End: last }),
  };
  const target = next[event.key];
  if (target === undefined || options.length === 0) return;
  event.preventDefault();
  options[target]?.focus();
}

function CountryOption({
  country,
  selected = false,
  onPick,
}: {
  country: PhoneCountry;
  selected?: boolean;
  onPick: (country: PhoneCountry) => void;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      aria-label={`${country.name} +${country.dial}`}
      tabIndex={-1}
      onClick={() => onPick(country)}
      className={cn(
        "flex min-h-12 w-full items-center gap-3 rounded-control px-3 text-left tipo-cuerpo text-texto hover:bg-superficie-hundida focus-visible:bg-superficie-hundida focus-visible:shadow-none",
        selected &&
          "bg-primario text-sobre-primario hover:bg-primario focus-visible:bg-primario",
      )}
    >
      <span aria-hidden="true">{country.flag}</span>
      <span className="flex-1 truncate">{country.name}</span>
      <span className="tabular">+{country.dial}</span>
      {selected ? (
        <Check size={18} strokeWidth={1.7} aria-hidden="true" />
      ) : null}
    </button>
  );
}

function Section({
  title,
  countries,
  onPick,
}: {
  title: string;
  countries: readonly PhoneCountry[];
  onPick: (country: PhoneCountry) => void;
}) {
  return (
    <div role="group" aria-label={title}>
      <p aria-hidden="true" className={sectionClass}>
        {title}
      </p>
      {countries.map((country) => (
        <CountryOption key={country.iso} country={country} onPick={onPick} />
      ))}
    </div>
  );
}

// Boards A5–A6 (follow-up 236): a search, the chosen country ticked, the
// frequent ones, then every country A–Z. A search shows its matches alone.
export function PhoneCountryList({
  chosen,
  onPick,
}: {
  chosen: PhoneCountry;
  onPick: (country: PhoneCountry) => void;
}) {
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";
  const others = (countries: readonly PhoneCountry[]) =>
    countries.filter((country) => country.iso !== chosen.iso);
  const matches = searchPhoneCountries(query);

  return (
    <div className="flex max-h-[inherit] flex-col p-2" onKeyDown={moveFocus}>
      <label className="mx-1 mt-1 mb-2 flex h-[52px] shrink-0 items-center gap-2.5 rounded-control border border-texto bg-superficie px-3.5 focus-within:border-primario focus-within:shadow-[inset_0_0_0_1px_var(--color-primario)]">
        <Search
          size={18}
          strokeWidth={1.7}
          aria-hidden="true"
          className="text-texto"
        />
        <input
          type="text"
          aria-label="Buscar país o código"
          placeholder="Buscar país o código"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-0 flex-1 bg-transparent tipo-cuerpo text-texto outline-none focus-visible:shadow-none"
        />
      </label>
      <div
        role="listbox"
        aria-label="Países"
        className="min-h-0 flex-1 overflow-y-auto"
      >
        {searching ? (
          matches.map((country) => (
            <CountryOption
              key={country.iso}
              country={country}
              selected={country.iso === chosen.iso}
              onPick={onPick}
            />
          ))
        ) : (
          <>
            <CountryOption country={chosen} selected onPick={onPick} />
            <Section
              title="Frecuentes"
              countries={others(frequentPhoneCountries)}
              onPick={onPick}
            />
            <Section
              title="Todos los países"
              countries={others(phoneCountries)}
              onPick={onPick}
            />
          </>
        )}
      </div>
      {searching && matches.length === 0 ? (
        <p className="px-3 py-2 tipo-secundario text-texto">
          No encontramos ese país.
        </p>
      ) : null}
    </div>
  );
}

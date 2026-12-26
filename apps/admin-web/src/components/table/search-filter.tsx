import { Search, X } from "../ui/icons";
import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/cn";
import { Input } from "../ui/input";

const settleMilliseconds = 300;

/** The search box itself: its glyph, and a × once it holds something. */
export function SearchField({
  label,
  placeholder = label,
  value,
  onChange,
}: {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  // The browser's own clear button paints outside the palette, so ours
  // takes its place.
  return (
    <div className="relative w-full md:max-w-[420px]">
      <Search
        size={18}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-texto"
      />
      <Input
        ref={input}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        // The × takes its room only while it shows, so an empty field has the
        // whole width for its placeholder.
        className={cn(
          "h-12 pl-11 text-ellipsis [&::-webkit-search-cancel-button]:appearance-none",
          value === "" ? "pr-2.5" : "pr-12",
        )}
      />
      {value === "" ? null : (
        <button
          type="button"
          aria-label="Borrar la búsqueda"
          onClick={() => {
            onChange("");
            input.current?.focus();
          }}
          className="absolute top-0.5 right-0.5 inline-flex size-11 items-center justify-center rounded-full text-texto focus-visible:shadow-foco"
        >
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/**
 * A list's free-text search (ADR-0062 allowlists it like any filter). The
 * route search owns the value (ADR-0042); typing settles for a moment before
 * it reaches the address, so each keystroke does not become a request.
 */
export function SearchFilter({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [text, setText] = useState(value);
  const [shown, setShown] = useState(value);
  const [sent, setSent] = useState(value);
  const latest = useRef(onChange);

  // The address caught up with what this field sent: keep whatever was typed
  // meanwhile. Anything else (back button, a link) came from elsewhere: show it.
  if (value !== shown) {
    setShown(value);
    if (value !== sent) setText(value);
  }

  useEffect(() => {
    latest.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === value) return undefined;
    const timer = setTimeout(() => {
      setSent(trimmed);
      latest.current(trimmed);
    }, settleMilliseconds);
    return () => clearTimeout(timer);
  }, [text, value]);

  return <SearchField label={label} value={text} onChange={setText} />;
}

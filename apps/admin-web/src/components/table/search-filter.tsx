import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Input } from "../ui/input";

const settleMilliseconds = 300;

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
  const input = useRef<HTMLInputElement>(null);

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

  // The browser's own clear button paints outside the palette, so ours
  // takes its place.
  return (
    <div className="relative w-full md:max-w-[420px]">
      <Search
        size={18}
        strokeWidth={1.7}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-texto"
      />
      <Input
        ref={input}
        type="search"
        aria-label={label}
        placeholder={label}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="h-12 pr-12 pl-11 [&::-webkit-search-cancel-button]:appearance-none"
      />
      {text === "" ? null : (
        <button
          type="button"
          aria-label="Borrar la búsqueda"
          onClick={() => {
            setText("");
            input.current?.focus();
          }}
          className="absolute top-0.5 right-0.5 inline-flex size-11 items-center justify-center rounded-full text-texto focus-visible:shadow-foco"
        >
          <X size={18} strokeWidth={1.7} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

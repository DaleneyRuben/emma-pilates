import { formatListDate } from "@pilates/api-contracts";
import { CalendarDays } from "../ui/icons";
import {
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentProps,
} from "react";
import { boliviaToday } from "../../lib/bolivia-time";
import { cn } from "../../lib/cn";
import { Input } from "../ui/input";
import { Popover, PopoverAnchor, PopoverContent } from "../ui/popover";
import {
  caretAfterMask,
  displayCivilDate,
  maskCivilDate,
  overtype,
  parseCivilDate,
} from "./civil-date";
import { MonthCalendar } from "./month-calendar";

type CivilDateInputProps = Omit<
  ComponentProps<typeof Input>,
  "type" | "inputMode" | "value" | "onChange" | "min" | "max"
> & {
  value: string;
  onChange: (value: string) => void;
  /** First and last days the calendar lets the Administrator pick. */
  min?: string;
  max?: string;
  /** Why a day before `min` or after `max` cannot be picked. */
  minReason?: string;
  maxReason?: string;
  /** The other end of a range this field closes or opens, for the band. */
  rangeStart?: string;
  rangeEnd?: string;
  /** The right field of a pair aligns its calendar to its right edge. */
  align?: "start" | "end";
  /** Classes for the text field itself; `className` sizes the whole field. */
  inputClassName?: string;
};

/** A fill or a paste arrives whole; a keystroke is one character. */
const isKeystroke = (event: ChangeEvent<HTMLInputElement>): boolean =>
  event.nativeEvent instanceof InputEvent &&
  event.nativeEvent.inputType === "insertText" &&
  (event.nativeEvent.data ?? "").length <= 1;

const isDeletion = (event: ChangeEvent<HTMLInputElement>): boolean =>
  event.nativeEvent instanceof InputEvent &&
  event.nativeEvent.inputType.startsWith("delete");

const isoOrNull = (value: string | undefined): string | null =>
  value === undefined ? null : parseCivilDate(value);

/**
 * A Bolivia civil date the Administrator types as `dd/mm/aaaa` or picks
 * from a small month calendar under the field (finding 83, follow-up 266).
 * The form keeps `YYYY-MM-DD` once the text is a real date, and the typed
 * text otherwise, so an invalid date stays on screen and cannot be submitted.
 */
const limitReason = (side: "desde" | "hasta", limit: string | undefined) => {
  const date = isoOrNull(limit);
  return date === null
    ? ""
    : `Elige una fecha ${side} el ${formatListDate(date)}.`;
};

export function CivilDateInput({
  value,
  onChange,
  onBlur,
  onClick,
  onFocus,
  placeholder = "dd/mm/aaaa",
  min,
  max,
  minReason,
  maxReason,
  rangeStart,
  rangeEnd,
  align = "start",
  className,
  inputClassName,
  disabled,
  ref,
  ...props
}: CivilDateInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  // The calendar is painted outside the form: a locked field closes it.
  if (disabled === true && open) setOpen(false);
  // Opened from the field, focus stays there for typing; from the button,
  // it moves to the day.
  const [fromButton, setFromButton] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const returnFocus = useRef(false);
  const shown = draft ?? displayCivilDate(value);
  // The mask rewrites the text, and the browser then leaves the caret at the
  // end: the digits of a day typed over a date already there were lost.
  // A new object each time: a digit equal to the one it replaces moves it too.
  const [caret, setCaret] = useState<{ at: number } | null>(null);
  useLayoutEffect(() => {
    if (caret !== null) field.current?.setSelectionRange(caret.at, caret.at);
  }, [caret]);
  // Entering the field selects its date, so what she types takes its place.
  const entering = useRef(false);

  const write = (next: string) => {
    setDraft(null);
    onChange(next);
    returnFocus.current = true;
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div ref={anchor} className={cn("relative w-full", className)}>
          <Input
            {...props}
            ref={(node) => {
              field.current = node;
              if (typeof ref === "function") ref(node);
              else if (ref) ref.current = node;
            }}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder={placeholder}
            disabled={disabled}
            value={shown}
            className={cn("pl-[42px]", inputClassName)}
            onFocus={(event) => {
              onFocus?.(event);
              entering.current = true;
              event.currentTarget.select();
            }}
            onClick={(event) => {
              onClick?.(event);
              // The press that focused it put the caret where it landed.
              const { selectionStart, selectionEnd } = event.currentTarget;
              if (entering.current && selectionStart === selectionEnd) {
                event.currentTarget.select();
              }
              entering.current = false;
              setFromButton(false);
              setOpen(true);
            }}
            onChange={(event) => {
              entering.current = false;
              const typed = isKeystroke(event);
              const at =
                event.target.selectionStart ?? event.target.value.length;
              const raw = typed
                ? overtype(event.target.value, at)
                : event.target.value;
              const filled = typed ? null : parseCivilDate(raw);
              const masked =
                filled === null ? maskCivilDate(raw) : displayCivilDate(filled);
              // A slash she has just deleted does not come back.
              const text =
                isDeletion(event) && !raw.endsWith("/")
                  ? masked.replace(/\/$/, "")
                  : masked;
              setCaret({ at: caretAfterMask(raw, at, text) });
              const parsed = parseCivilDate(text);
              setDraft(parsed === null ? text : null);
              onChange(parsed ?? text);
            }}
            onBlur={(event) => {
              setDraft(null);
              onBlur?.(event);
            }}
          />
          <button
            type="button"
            aria-label="Elegir en el calendario"
            aria-expanded={open}
            aria-haspopup="dialog"
            disabled={disabled}
            onClick={() => {
              setFromButton(true);
              setOpen(!open);
            }}
            className="absolute inset-y-1 left-px flex aspect-square items-center justify-center rounded-control text-texto hover:bg-superficie-hundida focus-visible:shadow-foco"
          >
            <CalendarDays aria-hidden size={18} strokeWidth={1.7} />
          </button>
        </div>
      </PopoverAnchor>
      <PopoverContent
        role="dialog"
        aria-label="Calendario"
        align={align}
        className="w-[360px] max-w-[calc(100vw-32px)] px-3 py-2"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (returnFocus.current) field.current?.focus();
          returnFocus.current = false;
        }}
        onEscapeKeyDown={() => {
          returnFocus.current = true;
        }}
        onInteractOutside={(event) => {
          if (anchor.current?.contains(event.target as Node)) {
            event.preventDefault();
          }
        }}
      >
        <MonthCalendar
          selected={parseCivilDate(value)}
          rangeStart={isoOrNull(rangeStart)}
          rangeEnd={isoOrNull(rangeEnd)}
          today={boliviaToday()}
          limits={{
            min: isoOrNull(min) ?? undefined,
            max: isoOrNull(max) ?? undefined,
            minReason: minReason ?? limitReason("desde", min),
            maxReason: maxReason ?? limitReason("hasta", max),
          }}
          focusOnMount={fromButton}
          onPick={write}
          onClear={() => write("")}
        />
      </PopoverContent>
    </Popover>
  );
}

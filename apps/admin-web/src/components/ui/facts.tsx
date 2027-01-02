import {
  Children,
  cloneElement,
  isValidElement,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "../../lib/cn";

const dot = " · ";

/** What stands between two « · », with the links or spans among the words. */
function factsOf(children: ReactNode): ReactNode[][] {
  const facts: ReactNode[][] = [[]];
  let words = "";
  const say = () => {
    const [first = "", ...rest] = words.split(dot);
    if (first !== "") facts.at(-1)?.push(first);
    facts.push(...rest.map((fact) => [fact]));
    words = "";
  };
  for (const part of Children.toArray(children)) {
    if (typeof part === "string" || typeof part === "number") {
      words += part;
      continue;
    }
    say();
    facts.at(-1)?.push(part);
  }
  say();
  return facts;
}

/** A line of its own in a `span`, whose class the facts keep. */
const isSpan = (
  node: ReactNode,
): node is ReactElement<{ children?: ReactNode }> =>
  isValidElement(node) && node.type === "span";

const takesTwoLines = (line: HTMLElement) =>
  line.offsetHeight >
  1.5 * Number.parseFloat(getComputedStyle(line).lineHeight);

/**
 * A line of facts joined with « · », as the apps break it: where it has no
 * room, it parts between two facts, with no dot at the end nor at the start.
 * A fact wider than the whole line still wraps. Anything with no « · », and a
 * line that fits, is drawn as it came.
 */
export function Facts({ children }: { children: ReactNode }) {
  const line = useRef<HTMLSpanElement>(null);
  // Once parted it stays so: with room again, it looks like the plain line.
  const [parted, setParted] = useState<"start" | "end" | null>(null);
  const facts = factsOf(children);
  const joined = facts.length > 1;
  useLayoutEffect(() => {
    const words = line.current;
    if (words === null || parted !== null) return;
    const measure = () => {
      if (!takesTwoLines(words)) return;
      const { textAlign } = getComputedStyle(words);
      setParted(textAlign === "right" || textAlign === "end" ? "end" : "start");
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const sizes = new ResizeObserver(measure);
    sizes.observe(words);
    return () => sizes.disconnect();
  }, [joined, parted]);

  const only = Children.toArray(children);
  const [whole] = only;
  if (only.length === 1 && isSpan(whole)) {
    return cloneElement(whole, {}, <Facts>{whole.props.children}</Facts>);
  }
  if (!joined) return children;
  if (parted === null) {
    return (
      <span ref={line} className="block">
        {children}
      </span>
    );
  }
  const dotAt = (index: number) => (
    <span data-dot="" className="whitespace-pre">
      {index < 0 || index >= facts.length - 1 ? null : dot}
    </span>
  );
  return (
    <span className={cn("datos", parted === "end" && "datos-al-final")}>
      <span>
        {facts.map((fact, index) => (
          // Facts have no identity of their own; their order is the line's.
          <span key={index}>
            {parted === "start" && index > 0 ? dotAt(index - 1) : null}
            {Children.toArray(fact)}
            {parted === "end" ? dotAt(index) : null}
          </span>
        ))}
      </span>
    </span>
  );
}

import { cn } from "../lib/cn";
import { typeColours } from "./block-names";

/** What each colour of the week is (4A). */
export function TypeKey() {
  return (
    <ul
      aria-label="Tipos de clase"
      className="ml-auto flex items-center gap-4 tipo-secundario text-texto"
    >
      {typeColours.map(({ name, className }) => (
        <li key={name} className="flex items-center gap-[7px]">
          <span
            aria-hidden="true"
            className={cn(
              "size-5 rounded-[6px] border border-borde-fuerte",
              className,
            )}
          />
          {name}
        </li>
      ))}
    </ul>
  );
}

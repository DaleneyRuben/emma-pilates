import { ChevronLeft } from "lucide-react";
import { useContext } from "react";
import { PageNameContext } from "./page-name-context";

export function BackLabel() {
  const page = useContext(PageNameContext);
  return (
    <>
      <span className="inline-flex size-9 items-center justify-center rounded-full bg-superficie">
        <ChevronLeft size={18} strokeWidth={1.7} aria-hidden="true" />
      </span>
      <span className="tipo-compacto-500">{page ?? "Volver"}</span>
    </>
  );
}

import { LoadingArea } from "../../../components/page/loading-area";
import { cn } from "../../../lib/cn";

const bone = "block bg-suave";

/** 347 (RW-pausa-salud-cargando): both fields while her classes load. */
export function PauseLoading() {
  return (
    <LoadingArea label="Cargando sus clases…" delayed>
      <span className="flex flex-col gap-3">
        <span className={cn(bone, "h-3.5 w-2/5 rounded-[8px]")} />
        <span className={cn(bone, "h-[52px] rounded-control")} />
        <span className={cn(bone, "h-3.5 w-2/5 rounded-[8px]")} />
        <span className={cn(bone, "h-[52px] rounded-control")} />
      </span>
    </LoadingArea>
  );
}

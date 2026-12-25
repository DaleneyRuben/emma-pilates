import { LoadingArea, LoadingRows } from "../components/page/loading-area";
import { cn } from "../lib/cn";

const bone = "block shrink-0 bg-suave";

function Lead({ className }: { className: string }) {
  return (
    <div
      className={cn(
        "flex h-[190px] flex-col gap-2.5 rounded-hero p-5 md:h-60",
        className,
      )}
    >
      <span className={cn(bone, "h-3 w-[120px] rounded-[6px]")} />
      <span className={cn(bone, "h-[22px] w-[190px] rounded-[8px]")} />
      <span className={cn(bone, "h-3.5 w-[150px] rounded-[7px]")} />
    </div>
  );
}

/** Inicio while it reads what waits: the shapes it will become. */
export function HomeLoading() {
  return (
    <LoadingArea label="Cargando el inicio…" delayed>
      <div className="flex flex-col gap-3 md:gap-3.5">
        <div className="grid gap-5 md:grid-cols-[2fr_1fr]">
          <Lead className="bg-destacado" />
          <Lead className="bg-superficie max-md:hidden" />
        </div>
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">
          {[0, 1, 2, 3].map((tile) => (
            <div
              key={tile}
              className="flex flex-col gap-2 rounded-tarjeta border border-borde bg-superficie p-4"
            >
              <span className={cn(bone, "size-10 rounded-full")} />
              <span className={cn(bone, "mt-3 h-7 w-1/2 rounded-[8px]")} />
              <span className={cn(bone, "h-3 w-[70%] rounded-[8px]")} />
            </div>
          ))}
        </div>
        <div className="lineas-suaves [--linea-desde:58px] md:rounded-tarjeta md:border md:border-borde md:bg-superficie md:px-4">
          <LoadingRows rows={4} />
        </div>
      </div>
    </LoadingArea>
  );
}

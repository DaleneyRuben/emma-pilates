import { QueryFailure } from "@pilates/mobile-core";
import { type QueryKey, useQueryClient } from "@tanstack/react-query";

/**
 * An Inicio with a count it could not read: said once over its tiles, which
 * show a dash meanwhile. «Reintentar» asks again for everything it counts.
 */
export function HomeFailure({
  onRetry,
  queryKeys,
}: {
  /** What the counts hang from besides the keys, such as her Branches. */
  onRetry?: () => void;
  queryKeys: readonly QueryKey[];
}) {
  const queryClient = useQueryClient();
  return (
    <QueryFailure
      label="No pudimos cargar lo de hoy."
      onRetry={() => {
        onRetry?.();
        for (const queryKey of queryKeys) void queryClient.invalidateQueries({ queryKey });
      }}
      variant="card"
    />
  );
}

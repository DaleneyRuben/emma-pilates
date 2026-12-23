import type { AdminClientPageDto } from "@pilates/api-contracts";
import { countFormat } from "../../components/table/pagination";
import { StatTile, StatTiles } from "../../components/ui/stat-tile";
import { useIsNarrowViewport } from "../../shell/use-media-query";

// 345 (RW-clientas): three figures; what each one counts goes under it on
// the laptop, where there is room.
export function ClientCounts({ page }: { page: AdminClientPageDto }) {
  const narrow = useIsNarrowViewport();
  const line = (text: string) => (narrow ? undefined : text);
  const active = page.activePlanClientCount;
  return (
    <StatTiles className="grid-cols-3 gap-2">
      <StatTile
        label="Clientas"
        figure={countFormat.format(page.studioClientCount)}
        line={line(
          `${active === 0 ? "ninguna" : countFormat.format(active)} con plan activo`,
        )}
      />
      {page.expiringClientCount === undefined ? null : (
        <StatTile
          label="Por vencer"
          figure={countFormat.format(page.expiringClientCount)}
          line={line("en los próximos 3 días")}
        />
      )}
      {page.unbookedClientCount === undefined ? null : (
        <StatTile
          label="Sin reservar"
          figure={countFormat.format(page.unbookedClientCount)}
          line={line("con plan y sin clase")}
        />
      )}
    </StatTiles>
  );
}

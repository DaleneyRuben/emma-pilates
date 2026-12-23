import type { AdminFeedbackPageDto } from "@pilates/api-contracts";
import { countFormat } from "../components/table/pagination";
import { Check, Eye, MessageSquare } from "../components/ui/icons";
import { StatTile, StatTiles } from "../components/ui/stat-tile";

// FIX-091 (W3 B): every comment in each status, whatever the filters.
export function FeedbackCounters({ page }: { page: AdminFeedbackPageDto }) {
  return (
    <StatTiles className="grid-cols-3 gap-2">
      <StatTile
        label="Sin leer"
        icon={MessageSquare}
        figure={countFormat.format(page.newCount)}
      />
      <StatTile
        label="Revisados"
        icon={Eye}
        figure={countFormat.format(page.reviewedCount)}
      />
      <StatTile
        label="Resueltos"
        icon={Check}
        figure={countFormat.format(page.resolvedCount)}
      />
    </StatTiles>
  );
}

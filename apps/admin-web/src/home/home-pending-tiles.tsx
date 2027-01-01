import { Link } from "@tanstack/react-router";
import { QueryFailure } from "../components/page/query-failure";
import { countFormat } from "../components/table/pagination";
import { IconDisc } from "../components/ui/icon-disc";
import {
  Banknote,
  ChevronRight,
  CirclePause,
  FileText,
  MessageSquare,
  Package,
  Users,
  type Icon,
} from "../components/ui/icons";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { cn } from "../lib/cn";
import { NewReceiptsNotice } from "../payments/new-receipts-notice";
import type { PendingKind, PendingRow } from "./home-pending";
import { HomeSection } from "./home-section";

const icons: Record<PendingKind, Icon> = {
  payments: Banknote,
  freezes: CirclePause,
  contactAlerts: Users,
  statements: FileText,
  feedback: MessageSquare,
  lowStock: Package,
};

const columns: Record<number, string> = {
  1: "md:grid-cols-1",
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-4",
};

/** The last tile takes what is left of its row. */
const lastTile = (count: number) =>
  cn(
    count % 2 === 1 && "last:col-span-2",
    count === 5 ? "md:last:col-span-2" : "md:last:col-span-1",
  );

/**
 * «Por resolver»: one tile for each waiting thing; the whole tile opens it.
 * What could not be read is said under them, never as «Todo al día».
 */
export function PendingTiles({
  rows,
  receiptsInApp,
  failure,
}: {
  rows: readonly PendingRow[];
  receiptsInApp: number;
  failure?: { error: unknown; retry: () => void };
}) {
  return (
    <HomeSection title="Por resolver">
      {receiptsInApp === 0 ? null : <NewReceiptsNotice count={receiptsInApp} />}
      {rows.length === 0 ? (
        failure === undefined && receiptsInApp === 0 ? (
          <NeutralNotice still icon="check">
            Todo al día: nada espera tu respuesta.
          </NeutralNotice>
        ) : null
      ) : (
        <ul
          className={cn(
            "grid grid-cols-2 gap-2.5 md:gap-4",
            columns[rows.length] ?? "md:grid-cols-3",
          )}
        >
          {rows.map(({ kind, count, title, note, to }) => {
            const Glyph = icons[kind];
            return (
              <li key={kind} className={cn("flex", lastTile(rows.length))}>
                <Link
                  to={to}
                  className="flex min-w-0 flex-1 flex-col gap-1 rounded-tarjeta border border-borde bg-superficie p-4 focus-visible:shadow-foco"
                >
                  <span className="flex items-center justify-between">
                    <IconDisc>
                      <Glyph size={20} aria-hidden="true" />
                    </IconDisc>
                    <ChevronRight size={18} aria-hidden="true" />
                  </span>
                  <span className="mt-2.5 tipo-cifra-grande">
                    {countFormat.format(count)}
                  </span>{" "}
                  <span className="tipo-compacto-500">{title}</span>
                  {note === undefined ? null : (
                    <>
                      {" "}
                      <span className="tipo-secundario">{note}</span>
                    </>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {failure === undefined ? null : (
        <QueryFailure
          error={failure.error}
          what="todo lo que espera tu respuesta"
          onRetry={failure.retry}
        />
      )}
    </HomeSection>
  );
}

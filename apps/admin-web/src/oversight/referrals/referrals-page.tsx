import { formatListDate } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { CatalogPage } from "../../catalog/catalog-page";
import type { SearchChange } from "../../catalog/catalog-search";
import { ClientPhoto } from "../../components/client-photo";
import type { RowCard } from "../../components/table/list-row";
import { countFormat, countedRange } from "../../components/table/pagination";
import { SearchFilter } from "../../components/table/search-filter";
import { StatusPill } from "../../components/ui/status-pill";
import { boliviaParts } from "../../lib/bolivia-time";
import type { NameSearch } from "../oversight-search";
import {
  referralTableQueryOptions,
  type ReferralRow,
} from "./referral-queries";

const count = (value: number, one: string, many: string) =>
  `${countFormat.format(value)} ${value === 1 ? one : many}`;

// The studio's Referrals, whatever the search (follow-up 28 counts people
// in the feminine; a Referral is a link, so it counts in the masculine).
// Credit is retired (PAY-005), so the count no longer splits by award.
const studioSummary = (total: number) =>
  total === 0
    ? "Todavía no hay referidos en el estudio"
    : count(total, "referido", "referidos");

const civilDate = (instant: string) =>
  formatListDate(boliviaParts(instant).date);

const referralColumns: ColumnDef<ReferralRow>[] = [
  { accessorKey: "referrerName", header: "Clienta que refiere" },
];

// The host's extra class for the invite (BKM-014).
const rewardLabel = (referral: ReferralRow): string | null => {
  const { inviteReward, inviteRewardGrantedAt } = referral;
  if (inviteReward === "granted" && inviteRewardGrantedAt !== null) {
    return `Sumada el ${civilDate(inviteRewardGrantedAt)}`;
  }
  return inviteReward === "owed" ? "Se suma con su próximo plan" : null;
};

// FIX-060 (walkthrough finding 86): her first confirmed Plan purchase. A
// backend before FIX-060 (a rollback) sends no «firstPurchaseAt».
const purchaseLine = (boughtAt: string | null | undefined): string =>
  boughtAt === null || boughtAt === undefined
    ? "todavía no compró"
    : `compró ${civilDate(boughtAt)}`;

// The row is the whole record (AW26): no panel, no link.
const referralCard = (referral: ReferralRow): RowCard => {
  const reward = rewardLabel(referral);
  return {
    avatar: <ClientPhoto name={referral.referrerName} photo={null} size={40} />,
    title: referral.referrerName,
    lines: [
      count(
        referral.referrerReferralCount,
        "referida en total",
        "referidas en total",
      ),
      `${referral.referredName} · se registró ${civilDate(referral.registeredAt)} · ${purchaseLine(referral.firstPurchaseAt)}`,
    ],
    ...(reward === null
      ? {}
      : { status: () => <StatusPill tone="neutral">{reward}</StatusPill> }),
  };
};

function EmptyReferrals({ searching }: { searching: boolean }) {
  return (
    <span className="flex flex-col items-center gap-1">
      <span className="text-texto">
        {searching
          ? "No se encontró ningún referido."
          : "Todavía no hay referidos."}
      </span>
      {searching ? (
        <span>Revisa cómo escribiste el nombre de la clienta.</span>
      ) : null}
      <span>
        Un referido nace cuando una clienta se registra con el código de otra.
      </span>
    </span>
  );
}

// AW26: a read-only list of the studio's Referrals for support and
// reconciliation; nothing here creates or edits one.
export function ReferralsPage({
  search,
  onSearchChange,
}: {
  search: NameSearch;
  onSearchChange: SearchChange<NameSearch>;
}) {
  const query = useQuery(referralTableQueryOptions(search));

  return (
    <CatalogPage
      title="Referidos"
      subtitle={
        query.data === undefined
          ? undefined
          : studioSummary(query.data.awardedCount + query.data.pendingCount)
      }
      loadingMessage="Cargando referidos…"
      what="los referidos"
      emptyMessage={<EmptyReferrals searching={search.q !== undefined} />}
      filter={
        <SearchFilter
          label="Buscar por nombre de clienta"
          value={search.q ?? ""}
          onChange={(text) =>
            onSearchChange({ q: text === "" ? undefined : text, page: 1 })
          }
        />
      }
      search={search}
      onPageChange={(page) => onSearchChange({ page })}
      rangeLabel={(window) => countedRange(window, "referido", "referidos")}
      query={query}
      columns={() => referralColumns}
      rows
      card={referralCard}
    />
  );
}

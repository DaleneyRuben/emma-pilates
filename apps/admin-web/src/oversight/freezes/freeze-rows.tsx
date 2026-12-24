import { formatListDate, type FreezeReviewDto } from "@pilates/api-contracts";
import type { ColumnDef } from "@tanstack/react-table";
import { RowOpener } from "../../catalog/catalog-page";
import { ClientPhoto } from "../../components/client-photo";
import type { RowCard } from "../../components/table/list-row";
import { formatDayCount, formatDayRange } from "../../lib/day-range";
import { freezeDecidedBy, freezeDecidedPlanEnd } from "./freeze-format";
import { FreezeResult } from "./freeze-result";

/** The rows are drawn by the cards at every width (345). */
export const freezeColumns: ColumnDef<FreezeReviewDto>[] = [
  { accessorKey: "clientName", header: "Clienta" },
];

const avatar = (freeze: FreezeReviewDto) => (
  <ClientPhoto name={freeze.clientName} photo={freeze.clientPhoto} size={40} />
);

const days = ({ startsOn, endsOn }: FreezeReviewDto) =>
  `${formatDayRange(startsOn, endsOn)} · ${formatDayCount(startsOn, endsOn)}`;

// Finding 52: the approver sees what approving does to the plan end; the
// rest of the request is in the review its row opens.
export const pendingFreezeCard = (
  freeze: FreezeReviewDto,
  open: (freeze: FreezeReviewDto) => void,
): RowCard => ({
  avatar: avatar(freeze),
  title: <RowOpener label={freeze.clientName} onOpen={() => open(freeze)} />,
  // Her Plan first, as in Clientas (345, owner 2026-12-22).
  lines: [
    freeze.planName,
    days(freeze),
    ...(freeze.planEndsOnAfter == null
      ? []
      : [`Vencería ${formatListDate(freeze.planEndsOnAfter)}`]),
  ],
});

/** A pause for her health opens her file, where it is (347). */
export const opensFile = (freeze: FreezeReviewDto): boolean =>
  freeze.kind === "health" && freeze.clientId !== undefined;

// Finding 53: a decided request is history, so it carries no decision.
export const decidedFreezeCard = (
  freeze: FreezeReviewDto,
  open: (freeze: FreezeReviewDto) => void,
): RowCard => {
  const planEnd = freezeDecidedPlanEnd(freeze);
  const decision = [
    freezeDecidedBy(freeze),
    planEnd === undefined ? undefined : `Vence ${planEnd}`,
    // W16 B/C: what the Client was told.
    freeze.refusalReason == null
      ? undefined
      : `Motivo enviado: «${freeze.refusalReason}»`,
  ].filter((part) => part !== undefined);
  return {
    avatar: avatar(freeze),
    title: opensFile(freeze) ? (
      <RowOpener label={freeze.clientName} onOpen={() => open(freeze)} />
    ) : (
      freeze.clientName
    ),
    lines: [
      `${freeze.planName} · ${days(freeze)}`,
      ...(decision.length === 0 ? [] : [decision.join(" · ")]),
    ],
    status: () => <FreezeResult freeze={freeze} />,
  };
};

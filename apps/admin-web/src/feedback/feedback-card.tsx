import { formatDateTime } from "@pilates/api-contracts";
import type { AdminFeedbackDto } from "@pilates/api-contracts";
import type { ColumnDef } from "@tanstack/react-table";
import { RowOpener } from "../catalog/catalog-page";
import { ClientPhoto } from "../components/client-photo";
import type { RowCard } from "../components/table/list-row";
import { appLabels, deviceLabel, typeLabels } from "./feedback-format";
import { FeedbackSender } from "./feedback-sender";
import { FeedbackStatusPill } from "./feedback-status-pill";

/** Follow-up 345: the comments are always rows, drawn by `feedbackCard`. */
export const feedbackColumns: ColumnDef<AdminFeedbackDto>[] = [
  { accessorKey: "text", header: "Comentario" },
];

// AW38: the comment leads; under it who sent it, its type and date, and the
// app with its version.
export const feedbackCard = (
  feedback: AdminFeedbackDto,
  open: (feedback: AdminFeedbackDto) => void,
): RowCard => ({
  avatar: <ClientPhoto name={feedback.senderName} photo={null} size={40} />,
  title: (
    <span className="line-clamp-3 md:line-clamp-2">
      <RowOpener label={feedback.text} onOpen={() => open(feedback)} />
    </span>
  ),
  lines: [
    <span key="sender" className="tabular">
      <FeedbackSender feedback={feedback} quiet />
      {` · ${typeLabels[feedback.type]} · ${formatDateTime(feedback.createdAt)}`}
    </span>,
    `${appLabels[feedback.app]} · ${deviceLabel(feedback)}`,
  ],
  tagBeside: true,
  status: (selected) => (
    <FeedbackStatusPill status={feedback.status} plain={selected} />
  ),
});

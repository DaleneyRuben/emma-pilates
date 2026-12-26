import { type NotificationDto, useListBranches } from "@pilates/api-contracts";
import type { NotificationAction } from "@pilates/mobile-core";

import type { useClientFetcher } from "../client-fetcher";
import { openLink } from "../studio/studio-links";

/**
 * Idea 16 (owner, 2026-12-23): «Tu primer mes» opens the Google page of the
 * Branch the notice names. The link is the one the studio has saved today, so
 * an old notice never opens a stale one; without a link there is no button.
 */
export function useGoogleReviewAction(fetcher: ReturnType<typeof useClientFetcher>) {
  const branches = useListBranches({ fetcher });
  const list = branches.data?.status === 200 ? branches.data.data : [];

  return (notice: Pick<NotificationDto, "type" | "destinationId">): NotificationAction | null => {
    if (notice.type !== "google_review") return null;
    const url = list.find(({ id }) => id === notice.destinationId)?.reviewUrl;
    return url ? { label: "Dejar una reseña en Google", onPress: () => openLink(url) } : null;
  };
}

import type { AdminClientDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { clientDetailQueryOptions } from "./client-detail-query";
import { ClientStatus } from "./client-status";

/**
 * The tag beside her name in the file. An account that is pending or
 * deactivated says so in its own notice.
 */
export function ClientFileStatus({ client }: { client: AdminClientDto }) {
  const { data } = useQuery(clientDetailQueryOptions(client.id));
  if ((data ?? client).accountStatus !== "active") return null;
  // The file is newer than the list row it was opened from.
  return (
    <ClientStatus
      client={
        data === undefined ? client : { ...client, planPause: data.planPause }
      }
      soon
    />
  );
}

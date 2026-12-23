import type { AdminClientDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { StatusPill } from "../../components/ui/status-pill";
import { clientDetailQueryOptions } from "./client-detail-query";
import { isPaused } from "./client-pause";
import { ClientStatus } from "./client-status";

/**
 * The tag beside her name in the file. An account that is pending or
 * deactivated says so in its own notice.
 */
export function ClientFileStatus({ client }: { client: AdminClientDto }) {
  const { data } = useQuery(clientDetailQueryOptions(client.id));
  if ((data ?? client).accountStatus !== "active") return null;
  if (isPaused(data ?? client)) {
    return <StatusPill tone="neutral">En pausa</StatusPill>;
  }
  return <ClientStatus client={client} soon />;
}

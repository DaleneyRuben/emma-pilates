import type { AdminClientDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { StatusPill } from "../../components/ui/status-pill";
import { clientDetailQueryOptions } from "./client-detail-query";
import { ClientStatus } from "./client-status";

/**
 * The tag beside her name in the file. An account that is pending or
 * deactivated says so in its own notice, and a Freeze only the file knows.
 */
export function ClientFileStatus({ client }: { client: AdminClientDto }) {
  const { data } = useQuery(clientDetailQueryOptions(client.id));
  if ((data ?? client).accountStatus !== "active") return null;
  if (
    data?.subscription.status === "active" &&
    data.subscription.freeze?.state === "approved"
  ) {
    return <StatusPill tone="neutral">Congelado</StatusPill>;
  }
  return <ClientStatus client={client} soon />;
}

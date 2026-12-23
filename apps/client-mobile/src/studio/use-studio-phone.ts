import { useListBranches } from "@pilates/api-contracts";

import { useClientFetcher } from "../client-fetcher";

/** The studio's WhatsApp when it has one number; with several, «El estudio» lists them (C29b). */
export function useStudioPhone(): string | undefined {
  const fetcher = useClientFetcher();
  const branches = useListBranches({ fetcher });
  const phones = new Set(
    (branches.data?.status === 200 ? branches.data.data : []).flatMap(({ whatsappNumbers }) =>
      whatsappNumbers.map(({ phone }) => phone),
    ),
  );
  const [only] = phones;
  return phones.size === 1 ? only : undefined;
}

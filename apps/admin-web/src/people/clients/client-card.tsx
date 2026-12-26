import { formatListDate, type AdminClientDto } from "@pilates/api-contracts";
import { RowOpener } from "../../catalog/catalog-page";
import { ClientPhoto } from "../../components/client-photo";
import type { RowCard } from "../../components/table/list-row";
import { classesLeft } from "./client-columns";
import { ClientPhone } from "./client-phone";
import { ClientStatus } from "./client-status";

// What an API before 1.7.0 does not say (3-A3-04).
type ListedClient = AdminClientDto & {
  lastPlanName?: string | null;
  hasPaidEvaluation?: boolean;
};

const planLine = (client: ListedClient): string => {
  const left = client.remainingClassAllowance;
  const plan = client.planName ?? "Sin plan";
  if (left === null) {
    return client.accountStatus === "pending"
      ? `${plan} · pendiente de activación`
      : client.planName === null && client.hasPaidEvaluation === true
        ? `${plan} · evaluación nutricional`
        : plan;
  }
  const extra = client.extraClasses ?? 0;
  return left === 0 && extra === 0
    ? `${plan} · no le quedan clases`
    : `${plan} · le quedan ${classesLeft(left, client.originalClassAllowance, client.extraClasses)}`;
};

// What her row says under her name: the Plan and how long it lasts, or when
// the last one ended, or since when she is a Client.
const linesOf = (client: ListedClient): string[] => {
  const ends =
    client.planEndsOn === null ? null : formatListDate(client.planEndsOn);
  switch (client.subscriptionStatus) {
    case "active":
      return [
        planLine(client),
        ...(client.planStartsOn == null
          ? []
          : [`Empieza el ${formatListDate(client.planStartsOn)}`]),
        ...(ends === null ? [] : [`Vence ${ends}`]),
      ];
    case "expired":
      return [
        ...(client.lastPlanName == null
          ? []
          : [`${client.lastPlanName} · no le quedan clases`]),
        ...(ends === null ? [] : [`Venció ${ends}`]),
      ];
    default:
      return [
        planLine(client),
        `Clienta desde ${formatListDate(client.clientSince)}`,
      ];
  }
};

/**
 * 345 (RW-clientas-ficha, RW-clientas-cel): a Client's row on the phone and
 * beside an open file. Under «Avísame» it says how to reach her and the day
 * she asked (follow-up 338b).
 */
export const clientCard = (
  client: AdminClientDto,
  open: (client: AdminClientDto) => void,
  { presale = false }: { presale?: boolean } = {},
): RowCard => ({
  avatar: <ClientPhoto name={client.name} photo={client.photo} size={40} />,
  title: <RowOpener label={client.name} onOpen={() => open(client)} />,
  lines: presale
    ? [
        <ClientPhone key="phone" phone={client.phone} empty="Sin celular" />,
        ...(client.presaleRequestedAt == null
          ? []
          : [`Pidió aviso el ${formatListDate(client.presaleRequestedAt)}`]),
      ]
    : linesOf(client),
  status: (selected) => <ClientStatus client={client} soon plain={selected} />,
});

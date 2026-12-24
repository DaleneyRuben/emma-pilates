import { formatListDate } from "@pilates/api-contracts";
import type { AdminClientDto } from "@pilates/api-contracts";
import { createColumnHelper } from "@tanstack/react-table";
import { RowOpener } from "../../catalog/catalog-page";
import { ClientPhoto } from "../../components/client-photo";
import { StatusPill } from "../../components/ui/status-pill";
import { ClientEmail } from "./client-email";
import { ClientPhone } from "./client-phone";
import { endsSoon } from "./client-ends-soon";
import { ClientStatus } from "./client-status";

const columns = createColumnHelper<AdminClientDto>();

const none = <span className="text-texto">—</span>;

// Walkthrough n.º 61: «5 de 8 + 1» when extra classes are live.
export const classesLeft = (
  remaining: number,
  original: number | null | undefined,
  extra: number | null | undefined,
): string =>
  `${remaining} de ${original ?? remaining}${extra ? ` + ${extra}` : ""}`;

// P03's «Vence»: the active Plan's last day, or when the last one ended.
const endsLabel = (client: AdminClientDto): string | null => {
  if (client.planEndsOn === null) return null;
  const date = formatListDate(client.planEndsOn);
  return client.subscriptionStatus === "active" ? date : `Venció el ${date}`;
};

// 345: the boards' widths; where they do not fit the list is `clientCard` rows.
export const clientTemplate =
  "minmax(0,1.5fr) minmax(0,1.6fr) 126px 88px 84px 90px minmax(0,.9fr) 92px";

/** «Avísame» (RW-clientas-avisame): «Pidió aviso el jue 17 dic» in one line. */
export const presaleTemplate = clientTemplate.replace(
  "minmax(0,1.5fr)",
  "224px",
);

// AW21 on P03 (follow-up 232): Clienta (with her Fundadora number), Contacto,
// Plan, Le quedan, Vence, Invitada por, Estado. FIX-091 (W8 A): «Última
// clase» right after «Vence», so what she needs and when she last came read
// together.
// Follow-up 338b (RW-clientas-avisame): under «Avísame» each row also says
// the day she asked, and a missing mobile reads «Sin celular».
export const clientColumns = (
  open: (row: AdminClientDto) => void,
  { presale = false }: { presale?: boolean } = {},
) => [
  columns.accessor("name", {
    header: "Clienta",
    cell: ({ row }) => (
      <span className="flex items-center gap-2.5">
        <ClientPhoto
          name={row.original.name}
          photo={row.original.photo}
          size={40}
        />
        <span className="flex flex-col min-w-0 items-start gap-px">
          <RowOpener
            label={row.original.name}
            onOpen={() => open(row.original)}
          />
          {row.original.founderNumber === null ? null : (
            <span className="tipo-secundario text-texto">
              Fundadora n.º {row.original.founderNumber}
            </span>
          )}
          {!presale || row.original.presaleRequestedAt == null ? null : (
            <span className="tipo-secundario text-texto tabular">
              Pidió aviso el {formatListDate(row.original.presaleRequestedAt)}
            </span>
          )}
        </span>
      </span>
    ),
  }),
  columns.accessor("email", {
    header: "Contacto",
    cell: ({ row }) => (
      <span className="flex flex-col tipo-secundario text-texto">
        <ClientEmail email={row.original.email} />
        <ClientPhone
          phone={row.original.phone}
          tone="text-texto"
          empty={presale ? "Sin celular" : undefined}
        />
      </span>
    ),
  }),
  columns.accessor("planName", {
    header: "Plan",
    cell: ({ row }) => {
      const plan = row.original.planName;
      const startsOn = row.original.planStartsOn;
      if (plan !== null) {
        return (
          <span className="flex flex-col text-texto">
            <span>{plan}</span>
            {/* Walkthrough n.º 60: the Plan bought after a spent Guest Pass. */}
            {startsOn == null ? null : (
              <span className="tipo-secundario text-texto tabular">
                Empieza el {formatListDate(startsOn)}
              </span>
            )}
          </span>
        );
      }
      // expired had a Plan; none never bought one (AdminClientDto.subscriptionStatus).
      return (
        <span className="text-texto">
          {row.original.subscriptionStatus === "expired"
            ? "Vencido"
            : "Sin plan"}
        </span>
      );
    },
  }),
  columns.accessor("remainingClassAllowance", {
    header: "Le quedan",
    cell: ({ row }) =>
      row.original.remainingClassAllowance === null ? (
        none
      ) : (
        <span className="text-texto tabular">
          {classesLeft(
            row.original.remainingClassAllowance,
            row.original.originalClassAllowance,
            row.original.extraClasses,
          )}
        </span>
      ),
  }),
  columns.accessor("planEndsOn", {
    header: "Vence",
    cell: ({ row }) => {
      const label = endsLabel(row.original);
      if (label === null) return none;
      if (endsSoon(row.original)) {
        return <StatusPill tone="accion">{label}</StatusPill>;
      }
      return <span className="tabular">{label}</span>;
    },
  }),
  columns.accessor("lastClassOn", {
    header: "Última clase",
    cell: ({ getValue }) => {
      const day = getValue();
      return day == null ? (
        none
      ) : (
        <span className="text-texto tabular">{formatListDate(day)}</span>
      );
    },
  }),
  columns.accessor("invitedByName", {
    header: "Invitada por",
    cell: ({ getValue }) => {
      const name = getValue();
      return name === null ? none : <span className="text-texto">{name}</span>;
    },
  }),
  columns.accessor("subscriptionStatus", {
    header: "Estado",
    cell: ({ row }) => <ClientStatus client={row.original} />,
  }),
];

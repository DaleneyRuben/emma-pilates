import type { ClientPhotoDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { ClientPhoto } from "../../components/client-photo";
import { DataTable } from "../../components/table/data-table";
import { staffProfileQueryOptions } from "../../session/staff-profile-query";
import { useIsNarrowViewport } from "../../shell/use-media-query";
import { ClientPhone } from "../clients/client-phone";
import { ContactActions, type ContactTarget } from "./contact-actions";

type Person = ContactTarget & { photo: ClientPhotoDto | null };

/** The rows are drawn by `card` at every width. */
const columns = [{ accessorKey: "name", header: "Clienta" }];

/**
 * The rows of every list to contact: who, why, her phone, and what to do. The
 * message is signed by who is signed in.
 */
export function ContactRows<Row extends Person>({
  people,
  lines,
  message,
  onLog,
}: {
  people: readonly Row[];
  lines: (person: Row) => string[];
  message: (person: Row, sender: string | null) => string | null;
  onLog: (person: ContactTarget) => void;
}) {
  const narrow = useIsNarrowViewport();
  const sender = useQuery(staffProfileQueryOptions()).data?.name ?? null;
  return (
    <DataTable
      columns={columns}
      rows={[...people]}
      rowId={(person) => person.clientId}
      asRows
      card={(person) => {
        const actions = (
          <ContactActions
            person={person}
            message={message(person, sender)}
            onLog={onLog}
          />
        );
        return {
          avatar: (
            <ClientPhoto name={person.name} photo={person.photo} size={40} />
          ),
          title: person.name,
          lines: [
            ...lines(person),
            <ClientPhone key="phone" phone={person.phone} />,
          ],
          ...(narrow ? { foot: actions } : { aside: actions }),
        };
      }}
    />
  );
}

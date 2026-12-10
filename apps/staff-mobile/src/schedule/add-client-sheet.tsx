import { useGetAssistantClientOverview, type AssistantClientDto } from "@pilates/api-contracts";
import {
  ClientFace,
  ConfirmationSheet,
  IconRowGroup,
  NoticeRow,
  QueryFailure,
  SheetTitle,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AssistantApiError } from "../assistant/assistant-api";
import { canBookFor, classesLeftLabel } from "../assistant/bookable-classes";
import { bookingRefusal } from "../assistant/booking-refusals";
import { ClientSearchField, SearchHint, useClientSearch } from "../assistant/client-search-parts";
import { useStaffFetcher } from "../staff-fetcher";
import { PersonRow } from "../ui/person-row";
import { SearchSheetFrame } from "./search-sheet-frame";

const fallback = "No pudimos completar la reserva. Inténtalo de nuevo.";

/** The class being added to, in the sheets' words: «Cadillac», «hoy 11:00». */
export type AddClientClass = {
  classTypeName: string;
  /** «hoy 11:00» or «vie 27 nov, 11:00». */
  when: string;
  /** Full: she joins the waitlist (E-H12d). */
  full: boolean;
  /** Her place if she joins now: the open waitlist plus one. */
  nextPosition: number;
};

/**
 * «Agregar una clienta» (E-H12b–d): search a Client in a sheet, then one
 * question: «¿Reservar a Lucía…?» or, on a full class, «¿Anotar a Lucía en la
 * lista de espera?». The question's X goes back to the search.
 */
export function AddClientSheets({
  klass,
  onAdd,
  onClose,
  onDone,
  visible,
}: {
  klass: AddClientClass;
  /** Books her or puts her on the waitlist; throws the server's refusal. */
  onAdd: (clientId: string) => Promise<void>;
  onClose: () => void;
  onDone: () => void;
  visible: boolean;
}) {
  const [chosen, setChosen] = useState<AssistantClientDto | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const first = chosen === null ? "" : (chosen.name.trim().split(/\s+/)[0] ?? chosen.name);

  const confirm = async () => {
    if (chosen === null) return;
    setBusy(true);
    setMessage(null);
    try {
      await onAdd(chosen.id);
      setChosen(null);
      onDone();
    } catch (error) {
      const code = error instanceof AssistantApiError ? error.code : null;
      setMessage(bookingRefusal(code) ?? fallback);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SearchSheet
        klass={klass}
        onChoose={(client) => {
          setMessage(null);
          setChosen(client);
        }}
        onClose={onClose}
        visible={visible && chosen === null}
      />
      <ConfirmationSheet
        busy={busy}
        confirmLabel={klass.full ? "Anotar en lista de espera" : `Reservar a ${first}`}
        confirmTestID="add-client-confirm-action"
        note={klass.full ? `Queda ${klass.nextPosition}.ª en la lista.` : undefined}
        onConfirm={() => void confirm()}
        onDismiss={() => setChosen(null)}
        testID="add-client-confirm"
        title={
          chosen === null
            ? ""
            : klass.full
              ? `¿Anotar a ${chosen.name} en la lista de espera?`
              : `¿Reservar a ${chosen.name} en ${klass.classTypeName}, ${klass.when}?`
        }
        tone="primary"
        visible={visible && chosen !== null}
      >
        {message === null ? null : (
          <View accessibilityLabel={message} accessibilityRole="alert">
            <NoticeRow bordered danger message={message} />
          </View>
        )}
      </ConfirmationSheet>
    </>
  );
}

function SearchSheet({
  klass,
  onChoose,
  onClose,
  visible,
}: {
  klass: AddClientClass;
  onChoose: (client: AssistantClientDto) => void;
  onClose: () => void;
  visible: boolean;
}) {
  const search = useClientSearch();
  const { results, searching } = search;
  return (
    <SearchSheetFrame onClose={onClose} testID="add-client-sheet" visible={visible}>
      <SheetTitle style={styles.title}>Agregar una clienta</SheetTitle>
      <Text variant="cuerpo">{`${klass.classTypeName} · ${klass.when}`}</Text>
      <View style={styles.field}>
        <Text variant="compacto-600">Buscar clienta</Text>
        <ClientSearchField search={search} />
      </View>
      {!searching ? null : results.isPending ? (
        <SearchHint accessibilityLabel="Buscando clientas">Buscando…</SearchHint>
      ) : results.isError || results.data.status !== 200 ? (
        <QueryFailure label="No pudimos buscar clientas." onRetry={() => void results.refetch()} />
      ) : results.data.data.length === 0 ? (
        <SearchHint>No encontramos a nadie</SearchHint>
      ) : (
        <IconRowGroup>
          {results.data.data.map((client) => (
            <ResultRow client={client} key={client.id} onChoose={onChoose} />
          ))}
        </IconRowGroup>
      )}
    </SearchSheetFrame>
  );
}

/** E-H12b: her classes left, or «Sin plan activo» (that row opens nothing). */
function ResultRow({
  client,
  onChoose,
}: {
  client: AssistantClientDto;
  onChoose: (client: AssistantClientDto) => void;
}) {
  const fetcher = useStaffFetcher();
  const overview = useGetAssistantClientOverview(client.id, { fetcher });
  const view = overview.data?.status === 200 ? overview.data.data.subscription : undefined;
  const bookable = canBookFor(view);
  const detail =
    view === undefined
      ? undefined
      : bookable
        ? classesLeftLabel(view.subscription)
        : "Sin plan activo";
  return (
    <PersonRow
      accessibilityLabel={client.name}
      detail={detail}
      face={<ClientFace fetcher={fetcher} name={client.name} photo={client.photo} size={40} />}
      name={client.name}
      onPress={bookable ? () => onChoose(client) : undefined}
      testID={`add-client-result-${client.id}`}
    />
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  // Clear of the X, as the core sheets' title row.
  title: { paddingRight: 40 },
});

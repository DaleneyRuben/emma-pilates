import {
  formatListDate,
  useGetAssistantClientOverview,
  type AssistantClientDto,
} from "@pilates/api-contracts";
import {
  ClientFace,
  ConfirmationSheet,
  FormSheet,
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
import {
  canBookClass,
  canJoinWaitlist,
  classesLeftFor,
  planEndsBefore,
  planStartsAfter,
} from "../assistant/bookable-classes";
import { bookingRefusalOf } from "../assistant/booking-refusals";
import { ClientSearchField, SearchHint, useClientSearch } from "../assistant/client-search-parts";
import { readFailed } from "../query-reads";
import { useStaffFetcher } from "../staff-fetcher";
import { PersonRow, personRowLine } from "../ui/person-row";

const fallback = "No pudimos completar la reserva. Inténtalo de nuevo.";

/** The class being added to, in the sheets' words: «Cadillac», «hoy 11:00». */
export type AddClientClass = {
  classTypeName: string;
  startsAt: string;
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
  // The class filled meanwhile: once read again as full, the question is the
  // waitlist and there is nothing to explain.
  const [filled, setFilled] = useState(false);
  const shown = filled && klass.full ? null : message;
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
      setFilled(error instanceof AssistantApiError && error.code === "session_full");
      setMessage(bookingRefusalOf(error) ?? fallback);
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
        {shown === null ? null : (
          <View accessibilityLabel={shown} accessibilityRole="alert">
            <NoticeRow bordered danger message={shown} />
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
    <FormSheet footFade onClose={onClose} testID="add-client-sheet" visible={visible}>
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
            <ResultRow
              classStartsAt={klass.startsAt}
              client={client}
              key={client.id}
              onChoose={onChoose}
              waitlist={klass.full}
            />
          ))}
        </IconRowGroup>
      )}
    </FormSheet>
  );
}

/**
 * E-H12b: her classes left (none once she used them all), or «Sin plan activo»; E1-agregar: the day her Plan
 * starts when the class comes before it, or ends when it comes after (V02-05). None of these rows opens,
 * except that a full class takes her on its waitlist with no classes left.
 */
function ResultRow({
  classStartsAt,
  client,
  onChoose,
  waitlist,
}: {
  classStartsAt: string;
  client: AssistantClientDto;
  onChoose: (client: AssistantClientDto) => void;
  /** The class is full: she only waits, which takes no class of hers. */
  waitlist: boolean;
}) {
  const fetcher = useStaffFetcher();
  const overview = useGetAssistantClientOverview(client.id, { fetcher });
  const view = overview.data?.status === 200 ? overview.data.data.subscription : undefined;
  const planStartsOn = planStartsAfter(view, classStartsAt);
  const planEndsOn = planEndsBefore(view, classStartsAt);
  const allowed = waitlist ? canJoinWaitlist : canBookClass;
  const bookable = allowed(view, classStartsAt) && planStartsOn === null;
  const hasPlan = view?.status === "active" || view?.status === "expiring_soon";
  const detail =
    view === undefined
      ? undefined
      : planStartsOn !== null
        ? `Su plan empieza el ${formatListDate(planStartsOn)}`
        : planEndsOn !== null
          ? `Su plan termina el ${formatListDate(planEndsOn)}`
          : hasPlan
            ? classesLeftFor(view, classStartsAt)
            : "Sin plan activo";
  // Her file did not load: the row says so, and a tap asks for it again.
  const failed = readFailed(overview);
  return (
    <PersonRow
      accessibilityLabel={
        failed
          ? `${client.name}. No pudimos cargar a la clienta. Reintentar`
          : [client.name, detail].filter(Boolean).join(", ")
      }
      detail={failed ? "No pudimos cargar a la clienta." : detail}
      face={<ClientFace fetcher={fetcher} name={client.name} photo={client.photo} size={40} />}
      name={client.name}
      onPress={
        failed ? () => void overview.refetch() : bookable ? () => onChoose(client) : undefined
      }
      trailing={failed ? <Text variant="enlace">Reintentar</Text> : undefined}
      testID={`add-client-result-${client.id}`}
    />
  );
}

ResultRow.rowLine = personRowLine;

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  // Clear of the X, as the core sheets' title row.
  title: { paddingRight: 40 },
});

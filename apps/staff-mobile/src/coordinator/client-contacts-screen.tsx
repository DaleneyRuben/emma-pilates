import {
  getGetAssistantClientOverviewQueryKey,
  getListClientContactsQueryKey,
  useListClientContacts,
  type LoggedClientContactDto,
} from "@pilates/api-contracts";
import {
  illustrations,
  FootScrollView,
  Glyph,
  colors,
  LoadingState,
  PrimaryButton,
  QueryFailure,
  Screen,
  spacing,
  StateScreen,
  Text,
  usePullToRefresh,
  useRefetchOnFocus,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { StyleSheet, View } from "react-native";

import type { ClientContactsParams } from "../navigation/staff-route-params";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { useIsTablet } from "../ui/use-is-tablet";
import { useContactLogging } from "./contact-logging";
import { contactCountLabel, contactHistoryTitle, contactNoteQuote } from "./contact-list-copy";

type CachedOverview = {
  status: number;
  data?: { client?: { name?: string; phone?: string | null } };
};

/** E-C16: one contact, «jue 19 nov · Respondió», her note in «», who logged it. */
function ContactEntry({ contact }: { contact: LoggedClientContactDto }) {
  const note = contactNoteQuote(contact.note);
  return (
    <View style={styles.entry} testID={`client-contact-${contact.contactId}`}>
      <View style={styles.disc}>
        {/* Board E-C16: a check when she is going to book, a handset for the rest. */}
        <Glyph
          color={colors.text}
          name={contact.outcome === "will_book" ? "check" : "handset"}
          size={20}
          strokeWidth={1.7}
        />
      </View>
      <View style={styles.entryBody}>
        <Text variant="titulo-fila">{contactHistoryTitle(contact)}</Text>
        {note === null ? null : <Text variant="compacto">{note}</Text>}
        {contact.contactedByName === null ? null : (
          <Text variant="secundario">{`Anotó ${contact.contactedByName}`}</Text>
        )}
      </View>
    </View>
  );
}

ContactEntry.rowLine = 40 + spacing.smLg;

/**
 * E-C16 / C16T Contactos: a Client's contact history under «‹ <her name>»,
 * the count, one row per contact (no chevron) and the solid «Anotar contacto».
 */
export function ClientContactsScreen({ route }: { route: { params: ClientContactsParams } }) {
  const { clientId } = route.params;
  const navigation = useNavigation<{ goBack: () => void }>();
  const fetcher = useStaffFetcher();
  const tablet = useIsTablet();
  const queryClient = useQueryClient();
  const logging = useContactLogging();
  const contacts = useListClientContacts(clientId, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const queryKeys = [getListClientContactsQueryKey(clientId)];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const cached = queryClient.getQueryData<CachedOverview>(
    getGetAssistantClientOverviewQueryKey(clientId),
  )?.data?.client;
  const name = route.params.clientName ?? cached?.name ?? "";
  const target = { clientId, name, phone: cached?.phone ?? null };
  const items = contacts.data?.status === 200 ? contacts.data.data.items : [];

  return (
    <Screen style={styles.screen}>
      <BackBar
        tabletWidth={560}
        back={name === "" ? undefined : name}
        onBack={() => navigation.goBack()}
        title="Contactos"
      />
      {contacts.isPending ? (
        <LoadingState label="Cargando los contactos" />
      ) : contacts.isError || contacts.data?.status !== 200 ? (
        <QueryFailure
          label="No pudimos cargar los contactos."
          onRetry={() => void contacts.refetch()}
        />
      ) : (
        <FootScrollView
          contentContainerStyle={[bodyScroll.content, tablet && styles.tablet]}
          refreshControl={refreshControl}
          style={bodyScroll.scroll}
        >
          {items.length === 0 ? (
            <StateScreen
              icon="chat"
              illustration={illustrations.empty}
              layout="inList"
              title="Todavía no hay contactos anotados."
            />
          ) : (
            <RowCard label={contactCountLabel(items.length)}>
              {items.map((contact) => (
                <ContactEntry contact={contact} key={contact.contactId} />
              ))}
            </RowCard>
          )}
          <View style={bodyScroll.end}>
            <PrimaryButton
              label="Anotar contacto"
              onPress={() => logging.startLog(target)}
              testID="client-contacts-log"
            />
          </View>
        </FootScrollView>
      )}
      {logging.overlay}
    </Screen>
  );
}

const styles = StyleSheet.create({
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  entry: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.smLg,
    paddingVertical: spacing.smLg,
  },
  entryBody: { flex: 1, gap: spacing.xxs },
  screen: { paddingHorizontal: spacing.lg },
  // 560 of rows, over the content's own side padding (E-C16T).
  tablet: { alignSelf: "center", maxWidth: 560 + 2 * spacing.lg, width: "100%" },
});

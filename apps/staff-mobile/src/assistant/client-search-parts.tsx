import {
  getSearchAssistantClientsQueryKey,
  useSearchAssistantClients,
} from "@pilates/api-contracts";
import {
  BoneList,
  Chevron,
  ClientFace,
  colors,
  ExceptionPill,
  fieldTextProps,
  FootScrollView,
  Glyph,
  IconRowGroup,
  illustrations,
  LineIcon,
  QueryFailure,
  radii,
  shadows,
  spacing,
  StatePill,
  StateScreen,
  surfaces,
  Text,
  usePullToRefresh,
  useRefetchOnFocus,
  RowLines,
} from "@pilates/mobile-core";
import { useEffect, useState, type ReactElement } from "react";
import { Circle, Path } from "react-native-svg";
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { PersonRow, personRowLine } from "../ui/person-row";
import { contactLines } from "./assistant-format";
import { planToStartLabel } from "./bookable-classes";
import { FootColumnScrollView } from "../ui/foot-column";

const minimumQueryLength = 2;
const debounceMilliseconds = 250;
const placeholder = "Buscar por nombre, teléfono o correo";

/**
 * The Client search shared by Clientas and the Assistant's «Hoy» (E7): the
 * typed text, the debounced query, and its results.
 */
export function useClientSearch() {
  const fetcher = useStaffFetcher();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), debounceMilliseconds);
    return () => clearTimeout(timer);
  }, [text]);

  const searching = query.length >= minimumQueryLength;
  const results = useSearchAssistantClients(
    { query },
    { fetcher, query: { enabled: searching, refetchOnMount: "always" } },
  );
  const queryKeys = [getSearchAssistantClientsQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  return { refreshControl, results, searching, setText, text };
}

export type ClientSearch = ReturnType<typeof useClientSearch>;

const newClientLabel = "Crear clienta nueva";

// The Buscar clienta redesign (option A, 2026-11-21): under the results «Crear
// clienta nueva» is an outlined button with a plus, not another white row.
// At rest Hoy draws it small (E-S01, E-S01T): 44 high in `boton-chico`.
export function NewClientLink({
  onPress,
  small = false,
}: {
  onPress: () => void;
  small?: boolean;
}) {
  return (
    <Pressable
      accessibilityLabel={newClientLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.newClient,
        small && styles.newClientSmall,
        pressed && styles.pressed,
      ]}
      testID="client-search-new-client"
    >
      <PlusIcon size={18} />
      <Text variant={small ? "boton-chico" : "boton-contorno"}>{newClientLabel}</Text>
    </Pressable>
  );
}

function PlusIcon({ size = 20 }: { size?: number }) {
  return (
    <LineIcon color={colors.text} size={size} strokeWidth={1.7}>
      <Path d="M12 5v14M5 12h14" />
    </LineIcon>
  );
}

/**
 * Before a search (option A): one block of rows with «Nueva clienta» and
 * «Facturas por subir», each behind a 50 disc. No hint asks for two letters;
 * the results simply appear from the second one.
 */
export function ClientSearchShortcuts({
  invoiceCount,
  onInvoices,
  onNewClient,
}: {
  /** How many wait, «—» when unknown; undefined with none. */
  invoiceCount: string | undefined;
  /** Omitted for the Coordinator, whose «Facturas por subir» is on Inicio (E-C04). */
  onInvoices?: () => void;
  onNewClient: () => void;
}) {
  return (
    <View style={styles.shortcuts}>
      <RowLines inset={personRowLine}>
        <Pressable
          accessibilityLabel="Nueva clienta"
          accessibilityRole="button"
          onPress={onNewClient}
          style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
          testID="client-search-new-client"
        >
          <View style={styles.disc}>
            <PlusIcon />
          </View>
          {/* E-C01: the title alone, no hint under it. */}
          <Text style={styles.shortcutBody} variant="titulo-fila">
            Nueva clienta
          </Text>
          <Chevron flush size={16} tone="muted" />
        </Pressable>
        {onInvoices === undefined ? null : (
          <Pressable
            accessibilityLabel={
              invoiceCount === undefined
                ? "Facturas por subir"
                : `Facturas por subir, ${invoiceCount}`
            }
            accessibilityRole="button"
            onPress={onInvoices}
            style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
            testID="client-search-invoices"
          >
            <View style={styles.disc}>
              <Glyph color={colors.text} name="document" size={20} strokeWidth={1.6} />
            </View>
            <Text style={styles.shortcutBody} variant="titulo-fila">
              Facturas por subir
            </Text>
            {/* Board E-C04 (audit E16): the count on the outline label, not a dark disc. */}
            {invoiceCount === undefined ? null : (
              <StatePill style={styles.count} testID="client-search-invoice-count">
                {invoiceCount}
              </StatePill>
            )}
            <Chevron flush size={16} tone="muted" />
          </Pressable>
        )}
      </RowLines>
    </View>
  );
}

export function ClientSearchField({ search }: { search: ClientSearch }) {
  const { setText, text } = search;
  const [focused, setFocused] = useState(false);
  // STA-031: with large letters the whole example is cut on a narrow phone.
  const { fontScale, width } = useWindowDimensions();
  const cramped = width / fontScale < 300;
  // The white field with the card shadow and a soft 400 rule at rest; typing or
  // focus rings it in 600 (E-S03). Its example stands upright (audit E12, kit `field`).
  return (
    <View style={[styles.field, (focused || text !== "") && styles.fieldActive]}>
      <LineIcon color={colors.text} size={18} strokeWidth={1.7}>
        <Circle cx={11} cy={11} r={6.5} />
        <Path d="M16 16l4 4" />
      </LineIcon>
      <TextInput
        {...fieldTextProps(text, "search")}
        accessibilityLabel={placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        onBlur={() => setFocused(false)}
        onChangeText={setText}
        onFocus={() => setFocused(true)}
        placeholder={cramped ? "Nombre o teléfono" : "Nombre, teléfono o correo"}
        // «Buscar» closes the keyboard, so the results under it can be reached (item 4).
        returnKeyType="search"
        style={[fieldTextProps(text, "search").style, styles.input]}
        testID="client-search-input"
        value={text}
      />
      {text === "" ? null : (
        <Pressable
          accessibilityLabel="Borrar búsqueda"
          accessibilityRole="button"
          hitSlop={spacing.sm}
          onPress={() => setText("")}
          style={styles.clear}
        >
          <Glyph color={colors.textMuted} name="cross" size={20} strokeWidth={1.6} />
        </Pressable>
      )}
    </View>
  );
}

/** What a search of two letters or more shows: loading, failure, nobody, or the Clients. */
export function ClientSearchResults({
  newClientLink,
  onNewClient,
  onOpen,
  search,
  selectedId,
  wrapperReachesFoot = false,
}: {
  newClientLink: ReactElement;
  onNewClient: () => void;
  onOpen: (clientId: string) => void;
  search: ClientSearch;
  selectedId?: string;
  /** In a column that runs to the foot itself (`FootColumn`): the list only pads for the bar. */
  wrapperReachesFoot?: boolean;
}) {
  const fetcher = useStaffFetcher();
  const Scroll = wrapperReachesFoot ? FootColumnScrollView : FootScrollView;
  const { refreshControl, results } = search;
  if (results.isPending) {
    return <SearchingClients />;
  }
  if (results.isError || results.data.status !== 200) {
    return (
      // Scrolled, so the button stands right under the failure (E-C01b), never behind the bar.
      <Scroll
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
        testID="client-search-failure"
      >
        <QueryFailure label="No pudimos buscar clientas." onRetry={() => void results.refetch()} />
        {newClientLink}
      </Scroll>
    );
  }
  const clients = results.data.data;
  if (clients.length === 0) {
    return (
      <StateScreen
        icon="person"
        illustration={illustrations.empty}
        layout="inList"
        primaryAction={{
          label: "Nueva clienta",
          onPress: onNewClient,
          testID: "client-search-empty-new-client",
        }}
        title="No encontramos a nadie"
      />
    );
  }
  return (
    <Scroll
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
      style={styles.scroll}
    >
      <IconRowGroup>
        {clients.map((client) => {
          const [contact, email] = contactLines(client.phone, client.email);
          const tag =
            client.accountStatus === "pending"
              ? "Pendiente"
              : client.pausedUntil
                ? // E-C20c: whichever pause it is.
                  "En pausa"
                : client.planStartsOn
                  ? planToStartLabel
                  : undefined;
          return (
            <PersonRow
              accessibilityLabel={[`Ver clienta ${client.name}`, contact, email, tag]
                .filter(Boolean)
                .join(", ")}
              detail={contact}
              detailSecond={email}
              face={
                <ClientFace fetcher={fetcher} name={client.name} photo={client.photo} size={40} />
              }
              key={client.id}
              name={client.name}
              onPress={() => onOpen(client.id)}
              selected={client.id === selectedId}
              testID={`client-result-${client.id}`}
              trailing={
                tag === undefined ? undefined : (
                  <ExceptionPill style={styles.tag}>{tag}</ExceptionPill>
                )
              }
            />
          );
        })}
      </IconRowGroup>
      {newClientLink}
    </Scroll>
  );
}

/** A quiet line of the search: a `cuerpo` sentence on a white card, never on the 100 screen. */
/** STA-014: the shape of the list while the search runs, as every other list. */
export function SearchingClients() {
  return (
    <View
      accessibilityLabel="Buscando clientas"
      accessibilityRole="progressbar"
      accessible
      testID="client-search-loading"
    >
      <BoneList inset={personRowLine} rows={4} />
    </View>
  );
}

export function SearchHint({ children }: { children: string }) {
  return (
    <View style={styles.hintCard}>
      <Text style={styles.hint} variant="cuerpo">
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  clear: { alignItems: "center", height: 32, justifyContent: "center", width: 32 },
  field: {
    ...shadows.card,
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.fieldBorder,
    borderRadius: radii.cell,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 52,
    paddingHorizontal: spacing.md + 1,
  },
  fieldActive: { borderColor: colors.fieldBorder, borderWidth: 2, paddingHorizontal: spacing.md },
  hint: { textAlign: "center" },
  hintCard: {
    ...surfaces.card,
    alignItems: "center",
    paddingVertical: spacing.xlSm,
  },
  input: { flex: 1, minHeight: 50 },
  list: {
    gap: spacing.md,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  count: { alignSelf: "center" },
  // E-C02, E-C20c: at the middle of the row.
  tag: { alignSelf: "center" },
  // Kit `icoDisc` (audit E16): rosa 100, no outline.
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  newClient: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.fieldBorder,
    borderRadius: radii.button,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: spacing.lg,
  },
  newClientSmall: { minHeight: 44 },
  pressed: { opacity: 0.7 },
  // The list reaches the screen's sides so the cards' shadows show.
  scroll: { marginHorizontal: -spacing.lg },
  shortcut: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.smLg,
  },
  shortcutBody: { flex: 1, gap: spacing.xxs },
  shortcuts: { ...surfaces.card, overflow: "hidden" },
});

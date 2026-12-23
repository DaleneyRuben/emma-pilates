import type { FirstClassItemDto, FirstClassMonthDto } from "@pilates/api-contracts";
import {
  ClientFace,
  colors,
  formatMonthHeading,
  illustrations,
  SectionTitle,
  spacing,
  StateScreen,
  Text,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../../staff-fetcher";
import { RowCard } from "../../ui/card-pieces";
import { PersonRow } from "../../ui/person-row";
import { firstClassRowLine } from "./first-class-copy";

/** Her face, her name, and how her first class went. */
export function FirstClassRow({
  onOpen,
  person,
}: {
  onOpen: (person: FirstClassItemDto) => void;
  person: FirstClassItemDto;
}) {
  const fetcher = useStaffFetcher();
  const line = firstClassRowLine(person);
  return (
    <PersonRow
      accessibilityLabel={`${person.name}. ${line}`}
      detail={line}
      face={
        <ClientFace
          fetcher={fetcher}
          name={person.name}
          photo={person.photo}
          size={40}
          tone="neutral"
        />
      }
      name={person.name}
      onPress={() => onOpen(person)}
      testID={`first-class-${person.clientId}`}
    />
  );
}

/** «Primeras clases de noviembre»: who came, who bought a Plan, who did not. */
function FirstClassMonth({ month }: { month: FirstClassMonthDto }) {
  const name = (formatMonthHeading(new Date().toISOString()).split(" ")[0] ?? "").toLowerCase();
  const figures = [
    { count: month.came, label: month.came === 1 ? "vino" : "vinieron" },
    { count: month.bought, label: month.bought === 1 ? "compró un plan" : "compraron un plan" },
    { count: month.withoutPlan, label: "sin plan todavía" },
  ];
  return (
    <View>
      <SectionTitle>{`Primeras clases de ${name}`}</SectionTitle>
      <View style={styles.month}>
        {figures.map(({ count, label }) => (
          <View
            accessibilityLabel={`${count} ${label}`}
            accessible
            key={label}
            style={styles.figure}
          >
            <Text variant="cifra">{String(count)}</Text>
            <Text variant="secundario">{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** «Primera clase»: the month, who missed it, and who came and bought no Plan. */
export function FirstClassList({
  items,
  month,
  onOpen,
  onSearch,
}: {
  items: readonly FirstClassItemDto[];
  month: FirstClassMonthDto;
  onOpen: (person: FirstClassItemDto) => void;
  onSearch: () => void;
}) {
  const groups = [
    { attended: false, title: "Faltaron a su primera clase" },
    { attended: true, title: "Vinieron y no compraron un plan" },
  ];
  return (
    <>
      <FirstClassMonth month={month} />
      {items.length === 0 ? (
        <StateScreen
          icon="person"
          illustration={illustrations.side}
          layout="card"
          textAction={{ label: "Buscar una clienta", onPress: onSearch }}
          title="Nadie para contactar"
        />
      ) : null}
      {groups.map(({ attended, title }) => {
        const people = items.filter((item) => item.attended === attended);
        return people.length === 0 ? null : (
          <RowCard key={title} label={`${title} · ${people.length}`}>
            {people.map((person) => (
              <FirstClassRow key={person.clientId} onOpen={onOpen} person={person} />
            ))}
          </RowCard>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  figure: { flex: 1, gap: 2 },
  month: {
    borderBottomWidth: 1,
    borderColor: colors.hairline,
    borderTopWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    paddingVertical: 14,
  },
});

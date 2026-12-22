import { useGetCurrentClientProfile, useListBranches } from "@pilates/api-contracts";
import { spacing, Text } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { Pressable, StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { openLink, whatsappUrl } from "./studio-links";

/** Says nothing about her health; she can change it before sending. */
const longerPauseMessage = (name: string | null) =>
  `Hola${name === null ? "" : `, soy ${name}`}. Quiero consultar por una pausa más larga para mi plan.`;

/**
 * Follow-up 347, rule 28 (C28, 28T): the one place that offers more time.
 * One number opens its chat; with several, «El estudio» lists them all (C29b).
 */
export function LongerPauseLine() {
  const navigation = useNavigation<{ popTo: (route: "Studio") => void }>();
  const fetcher = useClientFetcher();
  const profile = useGetCurrentClientProfile({ fetcher });
  const branches = useListBranches({ fetcher });
  const name = profile.data?.status === 200 ? profile.data.data.name : null;
  const phones = new Set(
    (branches.data?.status === 200 ? branches.data.data : []).flatMap(({ whatsappNumbers }) =>
      whatsappNumbers.map(({ phone }) => phone),
    ),
  );
  const [only] = phones;

  return (
    <View style={styles.line}>
      <Text variant="secundario">¿Necesitas más tiempo por salud?</Text>
      <Pressable
        accessibilityLabel="Escríbenos por WhatsApp"
        accessibilityRole="link"
        hitSlop={spacing.xs}
        onPress={() =>
          phones.size === 1 && only !== undefined
            ? openLink(whatsappUrl(only, longerPauseMessage(name)))
            : navigation.popTo("Studio")
        }
        style={styles.link}
      >
        <Text variant="enlace-secundario">Escríbenos</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { alignItems: "center", columnGap: spacing.xs, flexDirection: "row", flexWrap: "wrap" },
  // 44 pt to touch inside a line of text: the extra height takes no room.
  link: { justifyContent: "center", marginVertical: -spacing.md, minHeight: 44 },
});

import {
  getGetCurrentClientHomeQueryKey,
  markCurrentClientWelcomeSeen,
  useGetCurrentClientHome,
  useGetCurrentClientProfile,
} from "@pilates/api-contracts";
import { useHoldBiometricsEnabledToast } from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { WelcomeScreen } from "./welcome-screen";

/**
 * Follow-up 332 (M0): the welcome covers the app once, the first time a
 * Client signs in. Leaving it either way records it, so it never returns on
 * another device; until the home answers, the app shows as usual.
 */
export function WelcomeGate({ children, onRules }: { children: ReactNode; onRules: () => void }) {
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const home = useGetCurrentClientHome({ fetcher });
  const profile = useGetCurrentClientProfile({ fetcher });
  const [left, setLeft] = useState(false);
  const unseen = home.data?.status === 200 && !home.data.data.welcomeSeen;
  // «Listo: la próxima vez entras con Face ID.» stands over the tab bar (C02l), not on «Empezar».
  useHoldBiometricsEnabledToast(home.isPending || (unseen && !left));
  const name = profile.data?.status === 200 ? profile.data.data.name : null;

  const leave = (then?: () => void) => {
    setLeft(true);
    void markCurrentClientWelcomeSeen(undefined, fetcher)
      .then(() => queryClient.invalidateQueries({ queryKey: getGetCurrentClientHomeQueryKey() }))
      .catch(() => undefined);
    then?.();
  };

  return (
    <View style={styles.fill}>
      {children}
      {unseen && !left ? (
        <View style={StyleSheet.absoluteFill}>
          <WelcomeScreen
            firstName={name?.trim().split(/\s+/)[0] ?? null}
            onRules={() => leave(onRules)}
            onStart={() => leave()}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });

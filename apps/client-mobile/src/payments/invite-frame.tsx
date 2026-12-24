import { BandScrollView, Screen } from "@pilates/mobile-core";
import { cloneElement, type ReactElement, type ReactNode } from "react";
import { type RefreshControlProps, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PlacedHeader } from "../ui/drawn-top";
import { InviteDrawing, InviteTitle } from "./invite-hero";
import { inviteLayout, type InviteLayout } from "./invite-layout";

export function useInviteLayout(): InviteLayout {
  const { fontScale, height, width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  return inviteLayout({ fontScale, height, insetTop: top, width });
}

/**
 * The «Invita a una amiga» page, loading, failed or loaded: the circle and the
 * friends from the screen's top edge, the title, and what `children` holds.
 * All of it scrolls, the back control too.
 */
export function InviteFrame({
  backLabel,
  children,
  layout,
  notice,
  onBack,
  refreshControl,
}: {
  backLabel: string | undefined;
  children: ReactNode;
  layout: InviteLayout;
  notice?: ReactNode;
  onBack: () => void;
  refreshControl?: ReactElement<RefreshControlProps>;
}) {
  const { top } = useSafeAreaInsets();
  return (
    <Screen decoration="foot" edges={[]} style={styles.screen}>
      <BandScrollView
        refreshControl={
          refreshControl === undefined
            ? undefined
            : cloneElement(refreshControl, { progressViewOffset: top })
        }
      >
        <InviteDrawing layout={layout} />
        <PlacedHeader
          backLabel={backLabel}
          onBack={onBack}
          testID="invite-header"
          top={layout.backTop}
        />
        <InviteTitle layout={layout} />
        <View
          style={
            layout.column === undefined
              ? { paddingHorizontal: layout.margin }
              : [styles.column, { width: layout.column }]
          }
          testID="invite-column"
        >
          {children}
        </View>
      </BandScrollView>
      {notice}
    </Screen>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: "center" },
  screen: { padding: 0 },
});

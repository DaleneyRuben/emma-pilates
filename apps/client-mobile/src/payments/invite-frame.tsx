import {
  BandScrollView,
  PlacedHeader,
  Screen,
  ScreenFrameContext,
  useWhiteFootUnderTabBar,
} from "@pilates/mobile-core";
import { cloneElement, type ReactElement, type ReactNode, useContext } from "react";
import { type RefreshControlProps, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { WhiteLayer } from "../plans/layer";
import { InviteDrawing, InviteTitle } from "./invite-hero";
import { inviteLayout, type InviteLayout } from "./invite-layout";

export function useInviteLayout(): InviteLayout {
  const { fontScale, height, width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  return inviteLayout({ fontScale, height, insetTop: top, width });
}

/**
 * The «Invita a una amiga» page, loading, failed or loaded: the
 * drawing over the app's own ground, the title, and what `children` holds on one
 * white layer (owner, 2026-12-26). All of it scrolls but the ground, the back
 * control too.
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
    <Screen decoration="none" edges={[]} style={styles.screen}>
      <BandScrollView
        contentContainerStyle={styles.page}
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
        <InviteLayer layout={layout}>{children}</InviteLayer>
      </BandScrollView>
      {notice}
    </Screen>
  );
}

/** Edge to edge, and past the room the page keeps for the tab bar, down to the screen's foot. */
function InviteLayer({ children, layout }: { children: ReactNode; layout: InviteLayout }) {
  const bottom = useContext(ScreenFrameContext)?.bottom ?? 0;
  useWhiteFootUnderTabBar(true);
  return (
    <WhiteLayer
      layout={{ tablet: layout.column !== undefined }}
      style={{
        flexGrow: 1,
        marginBottom: -bottom,
        paddingBottom: bottom,
        paddingTop: layout.narrow ? 18 : 24,
      }}
      testID="invite-layer"
    >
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
    </WhiteLayer>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: "center" },
  page: { flexGrow: 1 },
  screen: { padding: 0 },
});

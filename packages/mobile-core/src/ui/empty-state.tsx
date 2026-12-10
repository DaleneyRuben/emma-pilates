import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import type { GlyphName } from "./glyph";
import { StateScreen } from "./state-screen";
import { spacing } from "./tokens";

type IconName = GlyphName;

export type EmptyStateProps =
  | {
      icon: IconName;
      /** The board's drawing in place of the glyph (rule 24). */
      illustration?: number;
      /** Not drawn: an empty state says one sentence, its title (design
       * principles §3.6). Kept until the screens drop it (package Z). */
      message?: string;
      /** The glyph alone, without its disc (FIX-082). */
      plainIcon?: boolean;
      title: string;
      testID?: string;
      /**
       * `framed` stands in a list on the ground; `card` draws the kit's white
       * `tarjeta` around it; `panel` is a tablet panel's «nothing chosen» card.
       */
      variant?: "card" | "framed" | "panel";
    }
  | {
      /** The action under the note, such as S21's «Reservar una clase». */
      action?: ReactNode;
      icon?: IconName;
      /** The board's drawing in place of the glyph (rule 24). */
      illustration?: number;
      /** Not drawn (design principles §3.6); kept until the screens drop it. */
      message?: string;
      title: string;
      /** `plain` is centred both ways on the screen. */
      variant: "plain";
    };

const layouts = { card: "card", framed: "ground", panel: "prompt", plain: "centred" } as const;

/**
 * An empty state drawn as v2's state block (follow-up 225 §6, `StateScreen`):
 * the drawing or glyph and one sentence, the title, and the next step if
 * any; never a second line (design principles §3.6).
 */
export function EmptyState(props: EmptyStateProps) {
  const { icon, illustration, title, variant = "framed" } = props;
  const action = props.variant === "plain" ? props.action : undefined;
  const plainIcon = props.variant === "plain" ? false : props.plainIcon;
  const testID = props.variant === "plain" ? undefined : props.testID;
  return (
    <StateScreen
      icon={icon}
      illustration={illustration}
      layout={layouts[variant]}
      plainIcon={plainIcon}
      testID={testID}
      testIDPrefix="empty-state"
      title={title}
    >
      {action === undefined ? null : (
        <View style={styles.action} testID="empty-state-action">
          {action}
        </View>
      )}
    </StateScreen>
  );
}

const styles = StyleSheet.create({
  action: { marginTop: spacing.sm, minWidth: 220 },
});

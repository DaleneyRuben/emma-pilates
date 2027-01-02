import {
  colors,
  Glyph,
  radii,
  type GlyphName,
  SectionTitle,
  shadows,
  spacing,
  surfaces,
  Text,
  type RowLine,
  RowLines,
} from "@pilates/mobile-core";
import { Children, isValidElement, type ReactNode, type Ref, useContext } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

/**
 * Rosa Emma pieces the staff boards repeat (equipo kit `lab`, `lst`, `note`,
 * `footer`): a section label lives inside its white card, never on the 100
 * screen; a fixed footer is a white panel with rounded top corners.
 */

/**
 * The words over one question or one fact («Motivo», «¿Cómo nos conoció?»), as
 * every field's label, a count at their end; `title` over a group of fields or
 * rows («Datos»). Never in capitals (rule R03, owner 2027-01-01).
 */
export function CardLabel({
  children,
  end,
  title = false,
}: {
  children: string;
  end?: string;
  title?: boolean;
}) {
  return (
    <View style={styles.labelRow}>
      <Text
        accessibilityRole="header"
        style={styles.label}
        variant={title ? "titulo-seccion" : "compacto-600"}
      >
        {children}
      </Text>
      {end === undefined ? null : <Text variant="pastilla">{end}</Text>}
    </View>
  );
}

/**
 * The rows of one list, a soft line between them (follow-up 370). Its
 * label is the group's title above them (redesign `sec`), with an
 * optional count at its end; a `heading` is the group's title inside
 * the block (E-D19, E-D23, E-D31, E-F13, E-N05, E-P01).
 * Children are the rows themselves.
 */
export function RowCard({
  children,
  heading,
  headingRoom = spacing.xs,
  inset,
  label,
  labelEnd,
  style,
  testID,
}: {
  children: ReactNode;
  heading?: string;
  /** What stands under the heading's words. */
  headingRoom?: number;
  /** For rows that do not say in `rowLine` where their words start. */
  inset?: RowLine;
  label?: string;
  labelEnd?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const empty = !Children.toArray(children).some(isValidElement);
  // With no rows (a day whose one class is the «Próxima» hero) there is no
  // empty white card under the title (walk of #437).
  const card = empty ? null : (
    <View style={[styles.card, style]} testID={testID}>
      {heading === undefined ? null : (
        <Text
          accessibilityRole="header"
          style={[styles.heading, { paddingBottom: headingRoom }]}
          variant="titulo-seccion"
        >
          {heading}
        </Text>
      )}
      <RowLines inset={inset} testID="row-card-hairline">
        {children}
      </RowLines>
    </View>
  );
  if (label === undefined) return card;
  return (
    <View>
      <SectionTitle right={labelEnd}>{label}</SectionTitle>
      {card}
    </View>
  );
}

/** An informative line (redesign kit `note`): the line glyph and the words in `compacto` on a white strip, no outline. */
export function SoftNote({
  icon = "alert",
  message,
  onCard = false,
  testID,
}: {
  icon?: GlyphName;
  message: string;
  /** Inside a white card: on rosa 50, so the strip still shows. */
  onCard?: boolean;
  testID?: string;
}) {
  return (
    <View style={[styles.note, onCard && styles.noteOnCard]} testID={testID}>
      <Glyph color={colors.text} name={icon} size={18} strokeWidth={1.7} />
      <Text style={styles.noteText} variant={onCard ? "cuerpo" : "compacto"}>
        {message}
      </Text>
    </View>
  );
}

/**
 * A task's fixed footer: a white panel cast upward with rounded top corners,
 * reaching the screen's sides (`bleed`, the `Screen`'s side padding) and its
 * bottom. The `Screen` leaves its bottom to the panel: `edges={taskEdges}`
 * with `taskScreen` (a task hides the tab bar, so the panel keeps the safe area).
 */
export function FooterPanel({
  bleed = spacing.lg,
  children,
  testID,
}: {
  bleed?: number;
  children: ReactNode;
  testID?: string;
}) {
  // Like `Screen`, it also stands outside a safe area provider (in tests).
  const bottom = spacing.lg + (useContext(SafeAreaInsetsContext)?.bottom ?? 0);
  return (
    <View
      style={[styles.footer, { marginHorizontal: -bleed, paddingBottom: bottom }]}
      testID={testID}
    >
      {children}
    </View>
  );
}

/**
 * A screen's actions (action block §6): the 52 pt primary, then at most one
 * secondary (an outline button or one link) 12 below, 24 under the content.
 * `pinned` is D04's «pie de acción»: a rosa 50 panel with a rubor rule on top,
 * pinned at the foot for a task whose actions must stay in reach. It goes
 * through the `Screen`'s 16 pt of padding and its bottom safe area to the edges.
 */
export function ActionBlock({
  children,
  pinned = false,
  ref,
  testID,
}: {
  children: ReactNode;
  pinned?: boolean;
  /** For a form that keeps them above the keyboard (`revealAboveKeyboard`). */
  ref?: Ref<View>;
  testID?: string;
}) {
  // Like `Screen`, it also stands outside a safe area provider (in tests).
  const bottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  if (!pinned)
    return (
      <View ref={ref} style={bodyScroll.end} testID={testID}>
        {children}
      </View>
    );
  return (
    <View
      ref={ref}
      style={[
        styles.pinned,
        { marginBottom: -(spacing.lg + bottom), paddingBottom: Math.max(spacing.lg, bottom) },
      ]}
      testID={testID}
    >
      {children}
    </View>
  );
}

/** The 600 card of a total alone, 20/20/8 (E-D01, E-D31). */
export const totalCard = { paddingBottom: spacing.sm, paddingTop: spacing.xlSm };

/** A task screen whose bottom belongs to its `FooterPanel`. */
export const taskEdges = ["top", "left", "right"] as const;

/** A scroll body under a fixed band: it reaches the screen's sides so card shadows show. */
export const bodyScroll = StyleSheet.create({
  content: {
    gap: spacing.smLg,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
    // 12 under the header, 8 of them its own (audit 2-21).
    paddingTop: spacing.xs,
  },
  scroll: { marginHorizontal: -spacing.lg },
  // For `FormScrollView`, whose scroll lets content overflow: this clips it
  // under the band. Its footer then needs no side bleed (`bleed={0}`).
  clip: { flex: 1, marginHorizontal: -spacing.lg, overflow: "hidden" },
  // `taskEdges`' screen: the footer panel pads the bottom itself.
  taskScreen: { paddingBottom: 0 },
  // «pie-de-accion» of the 1.7.0 boards: a screen's actions end its content,
  // 14 under it (the content's 10 plus 4), 8 between them.
  end: { gap: spacing.sm, marginTop: spacing.xs },
});

const styles = StyleSheet.create({
  card: { ...surfaces.card, overflow: "hidden" },
  footer: {
    ...shadows.footer,
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: spacing.smLg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.mdLg,
  },
  heading: { paddingTop: spacing.mdLg },
  label: { flex: 1 },
  labelRow: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  note: {
    alignItems: "flex-start",
    backgroundColor: colors.card,
    borderRadius: radii.cell,
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smLg,
  },
  // Board E-C12: 14/400 grows to 15 and the strip takes its rule.
  noteOnCard: {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.borderSoft,
    borderWidth: 1,
    gap: spacing.smLg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  noteText: { flex: 1 },
  // Board E-D04 «pie de acción».
  pinned: {
    ...shadows.footer,
    backgroundColor: colors.background,
    borderTopColor: colors.hairline,
    // A pinned footer: the content passes under it.
    // eslint-disable-next-line no-restricted-syntax
    borderTopWidth: 1,
    gap: spacing.sm,
    marginHorizontal: -spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
});

import { StyleSheet, type TextStyle, type ViewStyle } from "react-native";

import { brand, rosa } from "./tokens";
import {
  footerTextVariants,
  largeTextVariants,
  maxTextScale,
  textTones,
  textVariants,
  typeFaces,
  type TextVariant,
} from "./type-scale";

/** A rendered host element as `screen.toJSON()` returns it. */
export type RenderedNode = {
  children: (RenderedNode | string)[] | null;
  props: Record<string, unknown>;
  type: string;
};

type Rendered = RenderedNode | RenderedNode[] | null;

/** Rule 3: only titles, figures and strong text stand on 100, 200 or 500. */
const colouredGrounds = new Set<string>([rosa[100], rosa[200], rosa[300], rosa[400], rosa[500]]);
const tones = new Set<string>(Object.values(textTones));
// Initials on a fixed disc; larger on the Perfil discs (audit row 13, SE-04).
const initialsVariants = new Set<TextVariant>([
  "pastilla",
  "valor",
  // 344j: Fira SemiBold 14 on the 30 to 40 pt discs.
  "boton-chico",
  "titulo-seccion",
  "cifra",
  "cifra-grande",
]);
/** By the style, since several names share one: the audit reads the first of them. */
const isInitials = (variant: TextVariant) =>
  [...initialsVariants].some(
    (name) => JSON.stringify(textVariants[name]) === JSON.stringify(textVariants[variant]),
  );
/** White text belongs on 600 and 500; ink never sits on them (contrast). */
const darkGrounds = new Set<string>([rosa[500], rosa[600]]);
const lightGrounds = new Set<string>([
  brand.marfil,
  brand.tint,
  brand.rosaEmpolvado,
  rosa[50],
  rosa[100],
  rosa[200],
  brand.crema,
  brand.white,
  "#FFFFFF",
]);
const fieldFaces = new Set<string>([typeFaces.regular, typeFaces.italic]);

function textOf(node: RenderedNode): string {
  return (node.children ?? [])
    .map((child) => (typeof child === "string" ? child : textOf(child)))
    .join("")
    .replaceAll("\u00a0", " ")
    .trim()
    .slice(0, 60);
}

function sameList(left: readonly unknown[] | undefined, right: readonly unknown[] | undefined) {
  return JSON.stringify(left ?? []) === JSON.stringify(right ?? []);
}

function variantOf(style: TextStyle): TextVariant | undefined {
  const decoration =
    style.textDecorationLine === "line-through" ? undefined : style.textDecorationLine;
  // «Bs» as written inside a line of capitals is that line's own style.
  const transform = style.textTransform === "none" ? "uppercase" : style.textTransform;
  return (Object.keys(textVariants) as TextVariant[]).find((name) => {
    const variant: TextStyle = textVariants[name];
    return (
      variant.fontFamily === style.fontFamily &&
      variant.fontSize === style.fontSize &&
      variant.lineHeight === style.lineHeight &&
      (variant.letterSpacing ?? 0) === (style.letterSpacing ?? 0) &&
      variant.textTransform === transform &&
      variant.textDecorationLine === decoration &&
      sameList(variant.fontVariant, style.fontVariant) &&
      style.fontWeight === undefined &&
      style.fontStyle === undefined
    );
  });
}

function describeSize(style: TextStyle) {
  return `${style.fontFamily ?? "–"} ${style.fontSize ?? "–"}/${style.lineHeight ?? "–"}`;
}

function scaleCap(node: RenderedNode) {
  const cap = node.props.maxFontSizeMultiplier;
  return node.props.allowFontScaling === false || (typeof cap === "number" && cap <= maxTextScale);
}

/** Where a text stands: its ground, whether that is a layer, and how much it is dimmed. */
type Place = { ground: string | undefined; layer: boolean; opacity: number };

/**
 * A layer of «Elige tu plan», of the payment or of «¡Pago confirmado!» (follow-up
 * 357): round on its upper corners only, over the end of the one before.
 */
const isLayer = (style: ViewStyle) =>
  Number(style.borderTopLeftRadius ?? 0) > 0 && !style.borderBottomLeftRadius;

function auditText(node: RenderedNode, { ground, layer, opacity }: Place): string[] {
  const style = StyleSheet.flatten(node.props.style as TextStyle) ?? {};
  const label = `«${textOf(node)}»`;
  const variant = variantOf(style);
  // A text off the scale is a raw style: one line says enough.
  if (variant === undefined) return [`${label} is off the scale (${describeSize(style)})`];
  const problems: string[] = [];
  if (!tones.has(String(style.color))) problems.push(`${label} has colour ${String(style.color)}`);
  if (!scaleCap(node)) problems.push(`${label} grows past 1.3 times with the phone's text size`);
  // Only initials inside a fixed disc may stay put (rule 9).
  if (node.props.allowFontScaling === false && !isInitials(variant)) {
    problems.push(`${label} does not grow with the phone's text size`);
  }
  if (opacity > 0 && opacity < 1) problems.push(`${label} is transparent (${opacity})`);
  if (ground !== undefined) {
    if (style.color === textTones.onDark && lightGrounds.has(ground)) {
      problems.push(`${label} is white on ${ground}`);
    }
    if (style.color === textTones.ink && darkGrounds.has(ground)) {
      problems.push(`${label} is ink on ${ground}`);
    }
    // 344l: on Rosa empolvado, text is rosa cacao, never Plomo; but in the
    // approved layers (follow-up 357), at 5:1.
    if (style.color === textTones.ink && ground === brand.rosaEmpolvado && !layer) {
      problems.push(`${label} is Plomo on Rosa empolvado`);
    }
    // Follow-up 292: Destructivo reads only on white and the light grounds.
    if (style.color === textTones.destructivo && darkGrounds.has(ground)) {
      problems.push(`${label} is destructivo on ${ground}`);
    }
  }
  // The footer's styles sit on the screen's ground only (Marfil in 1.7.0).
  const footer = footerTextVariants.includes(variant);
  if (footer && ground !== undefined && ground !== brand.marfil) {
    problems.push(`${label} is ${variant} on ${ground}`);
  }
  if (
    ground !== undefined &&
    colouredGrounds.has(ground) &&
    !largeTextVariants.includes(variant) &&
    !(footer && ground === brand.marfil)
  ) {
    problems.push(`${label} is small text (${variant}) on ${ground}`);
  }
  return problems;
}

function auditField(node: RenderedNode): string[] {
  const style = StyleSheet.flatten(node.props.style as TextStyle) ?? {};
  const label = `field «${String(node.props.placeholder ?? node.props.accessibilityLabel ?? "")}»`;
  const figure = textVariants["cifra-grande"];
  const face =
    (fieldFaces.has(String(style.fontFamily)) && style.fontSize === textVariants.cuerpo.fontSize) ||
    (style.fontFamily === figure.fontFamily && style.fontSize === figure.fontSize);
  const onScale =
    face &&
    style.fontWeight === undefined &&
    tones.has(String(style.color)) &&
    tones.has(String(node.props.placeholderTextColor)) &&
    scaleCap(node);
  if (!onScale) {
    return [`${label} is off the scale (${style.fontFamily ?? "–"} ${style.fontSize ?? "–"})`];
  }
  // Rule 7: italic is for the example text only.
  const typed = typeof node.props.value === "string" && node.props.value.length > 0;
  return typed && style.fontFamily === typeFaces.italic
    ? [`${label} is italic with text in it`]
    : [];
}

/**
 * Owner, 2026-12-22 (1.7.0): a disabled main button is its 600 fill at 40 %,
 * text included, and she accepted the lower contrast. Follow-up 361 (14B):
 * a sheet's row that waits («Reenviar en 0:30») is at 45 %. No other text is dimmed.
 */
function isDisabledControl(node: RenderedNode, style: TextStyle): boolean {
  const state = node.props.accessibilityState as { disabled?: boolean } | undefined;
  return (
    node.props.accessibilityRole === "button" &&
    state?.disabled === true &&
    ((style.backgroundColor === rosa[600] && style.opacity === 0.4) || style.opacity === 0.45)
  );
}

function walk(node: RenderedNode | string, place: Place): string[] {
  if (typeof node === "string") return [];
  const style = StyleSheet.flatten(node.props.style as TextStyle) ?? {};
  const dims = typeof style.opacity === "number" && !isDisabledControl(node, style);
  const own = dims ? Number(style.opacity) : 1;
  const painted = typeof style.backgroundColor === "string";
  const next: Place = {
    ground: painted ? String(style.backgroundColor) : place.ground,
    layer: painted ? isLayer(style) : place.layer,
    opacity: place.opacity * own,
  };
  const here =
    node.type === "Text"
      ? auditText(node, next)
      : node.type === "TextInput"
        ? auditField(node)
        : [];
  return [...here, ...(node.children ?? []).flatMap((child) => walk(child, next))];
}

/**
 * Every rendered text that leaves the type scale (follow-ups 285 and 371):
 * a face, size, line height or spacing outside the variants, a colour other
 * than ink or white, no 1.3 cap on the phone's text size, transparency, or
 * small text straight on 100, 200 or 500. Pass `screen.toJSON()`.
 */
export function offScaleTexts(rendered: Rendered): string[] {
  if (rendered === null) return [];
  const roots = Array.isArray(rendered) ? rendered : [rendered];
  return roots.flatMap((root) => walk(root, { ground: undefined, layer: false, opacity: 1 }));
}

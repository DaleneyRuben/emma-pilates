import { brand, rosa } from "./tokens";

/**
 * The type scale (follow-up 371, owner 2026-12-25): Oranienbaum for titles and
 * the one main figure of a block, never under 30; Fira Sans for the rest; eight
 * sizes on a phone (44, 38, 34, 20, 17, 16, 14 and 12), and 64 for a tablet's
 * big titles. Mi plan's ring keeps its own size (follow-up 372). Every text in
 * both apps is one of these and nothing else; `Text` is the only place that
 * reads this table.
 *
 * Each style names its face file, which carries the weight. A custom font
 * with a separate `fontWeight` makes Android synthesise a bolder face or fall
 * back to the system font, so no style sets `fontWeight`.
 */
export const typeFaces = {
  display: "Oranienbaum_400Regular",
  regular: "FiraSans_400Regular",
  /** The example text of an empty field: the same ink, in italic. */
  italic: "FiraSans_400Regular_Italic",
  /** Row titles, strong compact text and the closed tabs' labels. */
  medium: "FiraSans_500Medium",
  semibold: "FiraSans_600SemiBold",
} as const;

type FaceName = (typeof typeFaces)[keyof typeof typeFaces];

export type TextVariantStyle = {
  fontFamily: FaceName;
  fontSize: number;
  fontVariant?: "tabular-nums"[];
  letterSpacing?: number;
  lineHeight: number;
  textDecorationLine?: "underline";
  textTransform?: "uppercase";
};

/** The spec's line-height ratio, rounded to a whole point. */
function face(fontFamily: FaceName, fontSize: number, ratio: number) {
  return { fontFamily, fontSize, lineHeight: Math.round(fontSize * ratio) };
}

/** The title of a screen with one big drawing: 1 % less between its letters. */
function moment(fontSize: number) {
  return { ...face(typeFaces.display, fontSize, 1.04), letterSpacing: -fontSize / 100 };
}

/** A code read letter by letter: 4 % between them. */
function spaced(style: ReturnType<typeof face>) {
  return { ...style, letterSpacing: Math.round(style.fontSize * 4) / 100 };
}

export const textVariants = {
  /** The title of a screen with one big drawing; on a 320 pt phone, `titulo-pagina`. */
  momento: moment(44),
  "momento-tableta": moment(64),
  "titulo-pagina": face(typeFaces.display, 34, 1.1),
  /** The main amount or figure, one per block. */
  "cifra-grande": face(typeFaces.display, 38, 1.1),
  // Follow-up 372, each one on its own so it is easy to change: the hour of one class, Mi plan's
  // count on a phone and on a tablet, and an invitation code by its length.
  "hora-grande": face(typeFaces.display, 38, 1.1),
  anillo: face(typeFaces.display, 80, 1),
  "anillo-tableta": face(typeFaces.display, 104, 1),
  codigo: spaced(face(typeFaces.display, 34, 1.1)),
  "codigo-largo": spaced(face(typeFaces.semibold, 20, 1.25)),
  /** The hour on a card and in a list (follow-up 372). */
  "hora-tarjeta": face(typeFaces.semibold, 20, 1.25),
  "hora-lista": face(typeFaces.semibold, 20, 1.25),
  /** The title over a group of rows, of a card and of a sheet. */
  "titulo-seccion": face(typeFaces.semibold, 20, 1.25),
  /** A total or a count. An amount in a list is `valor`. */
  cifra: face(typeFaces.semibold, 20, 1.25),
  /** The primary button's label. */
  boton: face(typeFaces.semibold, 17, 1.2),
  /** The day's number in a day tile. */
  "numero-dia": face(typeFaces.semibold, 17, 1.2),
  /** The large outlined button's label. */
  "boton-contorno": face(typeFaces.semibold, 16, 1.2),
  /** An amount in a list and strong text. */
  valor: face(typeFaces.semibold, 16, 1.3),
  "titulo-fila": face(typeFaces.medium, 16, 1.35),
  cuerpo: face(typeFaces.regular, 16, 1.4),
  "boton-chico": face(typeFaces.semibold, 14, 1.2),
  compacto: face(typeFaces.regular, 14, 1.45),
  "compacto-600": face(typeFaces.medium, 14, 1.45),
  secundario: face(typeFaces.regular, 14, 1.5),
  /** The label over one figure or one field; a group of rows takes `titulo-seccion`. */
  etiqueta: {
    ...face(typeFaces.semibold, 14, 1.2),
    letterSpacing: 1.4,
    textTransform: "uppercase" as const,
  },
  /** The role over a staff home's title (344q, E-I01): a `pastilla` in tracked capitals. */
  "etiqueta-chica": {
    ...face(typeFaces.semibold, 12, 1.2),
    letterSpacing: 1.4,
    textTransform: "uppercase" as const,
  },
  pastilla: face(typeFaces.semibold, 12, 1.2),
  /** Redesign: a closed tab's label in the floating tab bar. */
  pestana: face(typeFaces.medium, 14, 1.2),
  /** The open tab's label: Rosa profundo, no disc (344j). */
  "pestana-activa": face(typeFaces.semibold, 14, 1.2),
  /** A link standing on its own, such as «Volver» or «Ver horario». */
  enlace: face(typeFaces.semibold, 14, 1.45),
  /** A link inside a `cuerpo` sentence: the sentence's size, bold, underlined. */
  "enlace-cuerpo": face(typeFaces.semibold, 16, 1.4),
  /** A link inside a `secundario` line or a row. */
  "enlace-secundario": face(typeFaces.semibold, 14, 1.45),
  /** Perfil's footer, in `texto-pie` (follow-up 293), and a link in it. */
  pie: face(typeFaces.regular, 14, 1.6),
  "enlace-pie": face(typeFaces.semibold, 14, 1.6),
} satisfies Record<string, TextVariantStyle>;

export type TextVariant = keyof typeof textVariants;

/**
 * The only styles allowed straight on the 200 band or a 500 block (the
 * redesign's ground is the near-white 50, where any style may sit).
 */
export const largeTextVariants: readonly TextVariant[] = [
  "momento",
  "momento-tableta",
  "titulo-pagina",
  "hora-grande",
  "hora-tarjeta",
  "hora-lista",
  "titulo-seccion",
  "cifra-grande",
  "cifra",
  "valor",
];

/** One ink, and white on 600 (rule 5: never transparent). */
export const textTones = {
  /** Brand Book 1.7.0: Plomo #4A4A4A for all text on Marfil and white pieces. */
  ink: brand.plomo,
  /** The primary button's label (344d): #FFFFFF on Rosa profundo. */
  button: brand.buttonLabel,
  /** Text on Rosa profundo pieces (selected chips, counters, toasts). */
  onDark: brand.white,
  /** Text, icons and links on Rosa empolvado cards (344l): rosa cacao. */
  onRose: brand.cacao,
  /** Links on Marfil (344j): Rosa profundo, no underline. */
  link: rosa[600],
  /** «Cerrar sesión» on white only (follow-up 292). */
  destructivo: brand.destructivo,
  /** Perfil's footer on Fondo, with `pie` and `enlace-pie` only (follow-up 293). */
  "texto-pie": brand.textoPie,
} as const;

/** The footer's styles, the only small text allowed on Fondo (follow-up 293). */
export const footerTextVariants: readonly TextVariant[] = ["pie", "enlace-pie"];

export type TextTone = keyof typeof textTones;

/** Text grows with the phone's text size up to 1.3 times (rule 9). */
export const maxTextScale = 1.3;

/** A style's measures, for a layout that keeps room for its words. */
export const textMeasures = (variant: TextVariant) => {
  const { fontSize, lineHeight } = textVariants[variant];
  return { fontSize, lineHeight };
};

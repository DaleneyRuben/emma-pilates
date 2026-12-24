import { brand, rosa } from "./tokens";

/**
 * The Rosa Emma type scale (follow-up 285, owner 2026-11-20): the same
 * thirteen styles as the web, with the apps' sizes, plus the named variants.
 * Every text in both apps is one of these and nothing else; `Text` is the only
 * place that reads this table.
 *
 * Each style names its face file, which carries the weight. A custom font
 * with a separate `fontWeight` makes Android synthesise a bolder face or fall
 * back to the system font, so no style sets `fontWeight`.
 */
export const typeFaces = {
  /** Brand Book 1.7.0 (344j): Oranienbaum, for titles from 30 px up. */
  display: "Oranienbaum_400Regular",
  /** Crimson Pro SemiBold: section, card and list titles under 30 px. */
  serif: "CrimsonPro_600SemiBold",
  regular: "FiraSans_400Regular",
  /** The example text of an empty field: the same ink, in italic. */
  italic: "FiraSans_400Regular_Italic",
  /** Row titles, strong compact text and the closed tabs' labels. */
  medium: "FiraSans_500Medium",
  semibold: "FiraSans_600SemiBold",
  /** The primary button's label only (344j). */
  bold: "FiraSans_700Bold",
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

/** A title large enough to read tighter: 1 % less between its letters. */
function tightTitle(fontSize: number, ratio = 1.04) {
  return { ...face(typeFaces.display, fontSize, ratio), letterSpacing: -fontSize / 100 };
}

/** A code read letter by letter: 4 % between them. */
function spacedCode(fontSize: number) {
  return {
    ...face(typeFaces.serif, fontSize, 1.1),
    letterSpacing: Math.round(fontSize * 4) / 100,
  };
}

export const textVariants = {
  "titulo-pagina": face(typeFaces.display, 34, 1.1),
  /** «Bienvenida a Emma Pilates Studio» alone (C27). */
  "titulo-bienvenida": face(typeFaces.display, 36, 1.1),
  /** Redesign (option 3): the hour, the first thing read on a class or booking. */
  // Audit: proportional figures, as the kit draws them; tabular ones spread Lora's digits.
  "hora-grande": face(typeFaces.display, 54, 1),
  "titulo-seccion": face(typeFaces.serif, 26, 1.15),
  "titulo-bloque": face(typeFaces.serif, 24, 1.2),
  /** Redesign: a section's title over a list. */
  "titulo-lista": face(typeFaces.serif, 20, 1.2),
  /** A friend's name in «Tus invitadas» (follow-up 356). */
  "titulo-18": face(typeFaces.serif, 18, 1.2),
  /** The main card's hour (344e, 344j): Crimson Pro SemiBold 28. */
  "hora-tarjeta": face(typeFaces.serif, 28, 1.15),
  /** A list's hour (344e, 344j): Crimson Pro SemiBold 22, read before the row's title;
   * a Plan's price too (C08). */
  "hora-lista": face(typeFaces.serif, 22, 1.2),
  "cifra-grande": face(typeFaces.display, 38, 1.1),
  /** The referral code (344p): Crimson Pro SemiBold, 34 / 30 / 28 by length. */
  "codigo-34": face(typeFaces.serif, 34, 1.15),
  "codigo-30": face(typeFaces.serif, 30, 1.15),
  "codigo-28": face(typeFaces.serif, 28, 1.15),
  /** «Invita a una amiga» (follow-up 356): the title over the code, by the screen's width. */
  "titulo-36": tightTitle(36),
  "titulo-44": tightTitle(44),
  "titulo-56": tightTitle(56),
  "titulo-68": tightTitle(68),
  /** «Elige tu plan» (follow-up 357): the title beside the friend, by the screen. */
  "titulo-40": tightTitle(40),
  "titulo-46": tightTitle(46),
  "titulo-48": tightTitle(48),
  "titulo-50": tightTitle(50),
  "titulo-52": tightTitle(52),
  "titulo-80": tightTitle(80),
  "titulo-92": tightTitle(92),
  /** «Muy pronto abrimos Emma Pilates Studio» there, in four lines. */
  "titulo-27": tightTitle(27, 1.1),
  "titulo-29": tightTitle(29, 1.1),
  "titulo-32": tightTitle(32, 1.1),
  "titulo-33": tightTitle(33, 1.1),
  "titulo-42": tightTitle(42, 1.1),
  "titulo-62": tightTitle(62, 1.1),
  /** Inicio's big drawing (follow-up 360): the guest's title, and a tablet's greeting, title and rows. */
  "titulo-26": tightTitle(26, 1.1),
  "titulo-30": tightTitle(30, 1.1),
  "titulo-60": tightTitle(60, 1.1),
  "bloque-36": face(typeFaces.serif, 36, 1.15),
  "fila-17": face(typeFaces.medium, 17, 1.25),
  /** «¡Pago confirmado!» on a tablet. */
  "titulo-64": tightTitle(64),
  "titulo-84": tightTitle(84),
  "cuerpo-19": face(typeFaces.regular, 19, 1.4),
  "capa-18": face(typeFaces.regular, 18, 1.4),
  /** «¡Pago confirmado!» (follow-up 360): the plan's name, and the lines under the title. */
  "clases-28": face(typeFaces.display, 28, 1.1),
  "clases-32": face(typeFaces.display, 32, 1.1),
  "cuerpo-17": face(typeFaces.regular, 17, 1.4),
  /** A Plan's layer: its classes, its price, its lines and its strong words. */
  "clases-31": face(typeFaces.display, 31, 1.05),
  "clases-34": face(typeFaces.display, 34, 1.05),
  "clases-42": face(typeFaces.display, 42, 1.05),
  /** What waits in a box of the Administrator's Inicio, on a phone of 320 (8D). */
  "cifra-23": face(typeFaces.serif, 23, 1.1),
  "precio-24": face(typeFaces.serif, 24, 1.1),
  "precio-29": face(typeFaces.serif, 29, 1.1),
  "capa-14": face(typeFaces.regular, 14, 1.3),
  "capa-16": face(typeFaces.regular, 16, 1.3),
  "capa-14-600": face(typeFaces.semibold, 14, 1.25),
  "capa-16-600": face(typeFaces.semibold, 16, 1.3),
  "capa-15-600": face(typeFaces.semibold, 15, 1.3),
  "capa-18-600": face(typeFaces.semibold, 18, 1.3),
  /** The offer over the duration tabs on a tablet, and the tabs. */
  "oferta-17": face(typeFaces.medium, 17, 1.35),
  "duracion-15": face(typeFaces.semibold, 15, 1.2),
  "duracion-17": face(typeFaces.semibold, 17, 1.2),
  /** «¿Qué pasó?» under the difference of a cash close (17B). */
  "pregunta-18": face(typeFaces.medium, 18, 1.3),
  /** The line under that title on a tablet. */
  "cuerpo-18": face(typeFaces.regular, 18, 1.4),
  /** Its code, in the card's row (28, or 24 at 320 pt) or on its own (26, 21 from 15 letters). */
  "codigo-tarjeta": spacedCode(28),
  "codigo-26": spacedCode(26),
  "codigo-24": spacedCode(24),
  "codigo-21": spacedCode(21),
  /** «Elige tu próximo plan», in three lines beside the arch (follow-up 361). */
  "proximo-34": tightTitle(34, 1.02),
  "proximo-42": tightTitle(42, 1.02),
  "proximo-44": tightTitle(44, 1.02),
  "proximo-58": tightTitle(58, 1.02),
  "proximo-62": tightTitle(62, 1.02),
  /** The welcome (follow-up 361): its title by the screen, and its steps where they grow. */
  "bienvenida-38": tightTitle(38, 1.1),
  "bienvenida-58": tightTitle(58, 1.1),
  "saludo-20": face(typeFaces.medium, 20, 1.35),
  "paso-28": face(typeFaces.serif, 28, 1.2),
  "paso-15": face(typeFaces.regular, 15, 1.35),
  /** Mi plan's ring (follow-up 361): the count, on a phone and on a tablet, and its words there. */
  "anillo-80": face(typeFaces.serif, 80, 1),
  "anillo-104": face(typeFaces.serif, 104, 1),
  "anillo-18": face(typeFaces.medium, 18, 1.3),
  /** The payment in layers (follow-up 361): the amount on a tablet, and each step's title. */
  "titulo-76": tightTitle(76),
  "capa-titulo-19": face(typeFaces.serif, 19, 1.25),
  "capa-titulo-20": face(typeFaces.serif, 20, 1.25),
  "capa-titulo-22": face(typeFaces.serif, 22, 1.25),
  "capa-titulo-24": face(typeFaces.serif, 24, 1.25),
  /** «Revisa tu correo» (follow-up 361): its lines on a tablet, and its button. */
  "cuerpo-20": face(typeFaces.regular, 20, 1.4),
  "correo-21": face(typeFaces.semibold, 21, 1.4),
  "boton-17": face(typeFaces.semibold, 17, 1.2),
  /** «Tu pago está en revisión» (follow-up 361): its title at 320 pt and on a tablet. */
  "titulo-34": tightTitle(34),
  "titulo-78": tightTitle(78),
  cifra: face(typeFaces.serif, 26, 1.2),
  destacado: face(typeFaces.semibold, 19, 1.3),
  "titulo-fila": face(typeFaces.medium, 16, 1.35),
  // 1.2, as the boards: at 1 iOS cut the accents and the dots of «sesión».
  boton: face(typeFaces.bold, 19, 1.2),
  /** The solid button inside a notice: 14 and still Bold (C13b). */
  "boton-solido-chico": face(typeFaces.bold, 14, 1.2),
  "boton-chico": face(typeFaces.semibold, 14, 1.2),
  /** The large outlined button's label (open question 7). */
  "boton-contorno": face(typeFaces.semibold, 16, 1.2),
  /** The line over a list of rules, and each rule's title (C08m, C27, C28, C29). */
  "cuerpo-grande": face(typeFaces.regular, 16, 1.4),
  "titulo-regla": face(typeFaces.medium, 15, 1.3),
  cuerpo: face(typeFaces.regular, 15, 1.5),
  compacto: face(typeFaces.regular, 14, 1.45),
  /** A field's label: the one weight variant outside the table. */
  "compacto-600": face(typeFaces.medium, 14, 1.45),
  secundario: face(typeFaces.regular, 14, 1.5),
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
  "enlace-cuerpo": face(typeFaces.semibold, 15, 1.5),
  /** A link inside a `secundario` line or a row. */
  "enlace-secundario": face(typeFaces.semibold, 14, 1.45),
  /**
   * Perfil's footer on Fondo, in `texto-pie` (follow-up 293): an exception to
   * the scale that appears nowhere else.
   */
  pie: face(typeFaces.regular, 14, 1.6),
  /** A footer link: the same regular weight, underlined. */
  "enlace-pie": face(typeFaces.semibold, 14, 1.6),
} satisfies Record<string, TextVariantStyle>;

export type TextVariant = keyof typeof textVariants;

/**
 * The only styles allowed straight on the 200 band or a 500 block (the
 * redesign's ground is the near-white 50, where any style may sit).
 */
export const largeTextVariants: readonly TextVariant[] = [
  "titulo-pagina",
  "titulo-bienvenida",
  "hora-grande",
  "titulo-seccion",
  "titulo-bloque",
  "titulo-lista",
  "hora-tarjeta",
  "hora-lista",
  "cifra-grande",
  "cifra",
  "destacado",
];

/** The words of a layer in «Elige tu plan» and the payment: Plomo on each light one, Rosa empolvado too. */
export const layerTextVariants: readonly TextVariant[] = [
  "clases-28",
  "clases-31",
  "clases-32",
  "clases-34",
  "clases-42",
  "precio-24",
  "precio-29",
  "capa-14",
  "capa-16",
  "capa-18",
  "capa-14-600",
  "capa-15-600",
  "capa-16-600",
  "capa-18-600",
  "capa-titulo-19",
  "capa-titulo-20",
  "capa-titulo-22",
  "capa-titulo-24",
  "paso-15",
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

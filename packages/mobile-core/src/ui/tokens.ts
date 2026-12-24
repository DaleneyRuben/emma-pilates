// Rosa Emma (follow-up 284, owner 2026-11-20): one scale of seven tones plus
// crema and white. Rosa profundo (600) is the darkest tone. Colour lives in
// large areas (screen 100, header band 200, solid 600 and 500 blocks); small
// text sits only on white, 50 or 600.
export const rosa = {
  50: "#FEF6F2",
  100: "#F9E7DF",
  200: "#E7CCBF",
  300: "#DAB9AB",
  400: "#CDA697",
  500: "#B78380",
  600: "#93615D",
} as const;

// Brand Book 1.7.0 (follow-ups 344j–344q, owner 2026-12-19): Plomo ink on
// Marfil, Rosa empolvado main cards with rosa cacao text, Rosa profundo only
// for the primary button, links and what is selected.
export const brand = {
  plomo: "#4A4A4A",
  rosaEmpolvado: "#DABDB8",
  arena: "#D8C9BB",
  /** The third light layer of «Elige tu plan» (follow-up 357): Plomo on it is 6.38:1. */
  arenaClara: "#E4D9CE",
  marfil: "#FAF7F2",
  rosaProfundo: rosa[600],
  /** Text, icons and links on Rosa empolvado (344l): 4.65:1. */
  cacao: "#6A4643",
  /** Icon discs, initials, read notifications, the plan ring's track. */
  tint: "#EFE1DD",
  /** Outlined chips, small buttons and tags. */
  outline: "#C8A09D",
  // Legacy names kept for the few callers that still read them.
  rubor: rosa[200],
  arcilla: rosa[400],
  paloDeRosa: rosa[500],
  crema: "#FAF7F2",
  /** White pieces: chips, fields, sheets, the tab bar. */
  white: "#FFFDFA",
  /** The primary button's label only (344d): 5.11:1 on Rosa profundo. */
  buttonLabel: "#FFFFFF",
  // Follow-up 292, kept in 1.7.0 (open question 8): actions that end something.
  destructivo: "#A04640",
  /** Perfil's footer (open question 6): Plomo, like all text. */
  textoPie: "#4A4A4A",
} as const;

const white = brand.white;
const ink = brand.plomo;
const deep = rosa[600];
const line = brand.rosaEmpolvado;

// Token names predate the Brand Book; each keeps its role so every screen
// picks the 1.7.0 look up.
export const colors = {
  background: brand.marfil,
  surface: brand.marfil,
  band: brand.marfil,
  // White pieces: fields, sheets, chips and the tab bar.
  white,
  card: white,
  // The screen's main card: flat Rosa empolvado with rosa cacao text (344l).
  emphasis: brand.rosaEmpolvado,
  onEmphasis: brand.cacao,
  medio: brand.rosaEmpolvado,
  onMedio: brand.cacao,
  // Lines between rows: Rosa empolvado, edge to edge (344p #2).
  hairline: line,
  surfaceSubtle: brand.marfil,
  rowHover: brand.tint,
  // The primary button and the selected chip, day or row: Rosa profundo.
  primary: deep,
  onPrimary: brand.buttonLabel,
  primaryHover: rosa[500],
  primaryPressed: rosa[500],
  primaryTint: brand.tint,
  primaryWash: brand.tint,
  primaryOnTint: ink,
  primaryDeep: deep,
  // Initials circles: #EFE1DD with Plomo letters.
  secondaryAccent: brand.tint,
  secondaryTint: brand.tint,
  text: ink,
  textSecondary: ink,
  textMuted: ink,
  textSubtle: ink,
  // Chips, tags and small buttons are outlined in #C8A09D; fields in Plomo (8.73:1).
  borderStrong: brand.outline,
  fieldBorder: ink,
  border: brand.outline,
  borderSoft: line,
  divider: line,
  rule: line,
  // States are said with words and weight; errors keep the brick (open q. 11).
  success: ink,
  successText: ink,
  warning: ink,
  warningText: ink,
  error: brand.destructivo,
  errorText: brand.destructivo,
  errorSurface: white,
  errorDisabledBorder: brand.outline,
  errorDisabledText: ink,
  warningTitle: ink,
  warningBody: ink,
  successTint: brand.tint,
  warningTint: brand.tint,
  warningRule: brand.outline,
  errorTint: white,
  errorPill: brand.tint,
  neutralTint: brand.tint,
  neutralWash: brand.tint,
  neutralPill: brand.tint,
  accentTint: brand.tint,
  accentWash: brand.tint,
  inkTint: brand.tint,
  disabledBackground: brand.tint,
  disabledText: ink,
  iconQuiet: ink,
  // Class-type bars.
  typeReformer: deep,
  typeMat: rosa[300],
  typeCadillac: rosa[500],
  typeOther: rosa[400],
  // The veil behind a sheet (open question 13).
  scrim: "rgba(74,74,74,0.5)",
  destructivo: brand.destructivo,
  onDestructivo: white,
  textoPie: brand.textoPie,
  // The sheet's grab handle (open question 18) and the decorative branch (19).
  handle: brand.arena,
  branch: brand.outline,
  // Skeletons (open question 16).
  skeleton: brand.tint,
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  smd: 6,
  sm: 8,
  smLg: 10,
  md: 12,
  mdLg: 14,
  lg: 16,
  lgXl: 18,
  xlSm: 20,
  xl: 24,
  xlLg: 26,
  xxl: 32,
  xxxl: 40,
} as const;

export const radii = {
  button: 18,
  /** Day cells, fields, options and informative lines. */
  cell: 14,
  control: 8,
  inset: 14,
  card: 20,
  /** A chosen class or invoice row, filled Rosa profundo. */
  chosenRow: 16,
  frame: 20,
  hero: 24,
  // The header band's lower corners and a sheet's upper corners.
  band: 28,
  pill: 999,
} as const;

const none = {} as const;
const tabBarShadow = { boxShadow: "0 8px 22px -8px rgba(74,74,74,0.55)" } as const;

/** 1.7.0 has no shadows; only the tab bar keeps its own (344j). */
export const shadows = {
  button: none,
  card: none,
  hero: none,
  floating: none,
  disc: none,
  footer: none,
  sheet: none,
  tabBar: tabBarShadow,
  toast: none,
} as const;

/** A white card of radius 20 is no box in 1.7.0: flat on Marfil with a line above and below. */
const flatCard = {
  backgroundColor: "transparent",
  borderBottomWidth: 1,
  borderColor: brand.rosaEmpolvado,
  borderRadius: 0,
  borderTopWidth: 1,
} as const;

export const surfaces = {
  /**
   * Rows, facts or a text between two lines. They start and end with the
   * lines (344u): no side padding, and a row's arrow is `flush`.
   */
  card: flatCard,
  flatCard,
  /**
   * A block with a full-width button, a field or options (344u): no lines and
   * no side padding, so its controls are as wide as the content above them.
   */
  controls: { backgroundColor: "transparent", paddingTop: 6 },
  /** A card inside a floating sheet, and the plan summary card (344p #1): an outlined white box. */
  outlined: {
    backgroundColor: white,
    borderColor: brand.rosaEmpolvado,
    borderRadius: radii.card,
    borderWidth: 1,
  },
  // The main card: flat Rosa empolvado, radius 24, no shadow (344j).
  emphasis: { backgroundColor: colors.emphasis, borderRadius: radii.hero },
  medio: { backgroundColor: colors.medio, borderRadius: radii.card },
  soft: {
    backgroundColor: brand.tint,
    borderColor: brand.rosaEmpolvado,
    borderRadius: 16,
    borderWidth: 1,
  },
} as const;

/**
 * A block between lines right under another one, `gap` points away (344u):
 * the line over it is the other one's, so the two never almost touch.
 */
export const joinedCard = (gap: number = spacing.smLg) =>
  ({ borderTopWidth: 0, marginTop: -gap }) as const;

/** A block between lines right under a closed card, whose border is the line (344u). */
export const underCard = { borderTopWidth: 0 } as const;

/** A line drawing on a rose card: cacao, never white (owner decisions 344l and 344n). */
export const figureOnRose = { opacity: 0.9, tintColor: colors.onEmphasis } as const;

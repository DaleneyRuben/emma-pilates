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

export const brand = {
  rubor: rosa[200],
  arcilla: rosa[400],
  paloDeRosa: rosa[500],
  rosaProfundo: rosa[600],
  crema: "#F9F4F2",
  white: "#FFFBFB",
  // Follow-up 292 (owner 2026-11-27): the one hue outside the rosa family, a
  // muted brick only for actions that end something («Cerrar sesión»).
  destructivo: "#A04640",
  // Follow-up 293 (owner 2026-11-27): a slightly darker Rosa profundo for
  // Perfil's footer, the one small text on Fondo (4.72:1 on #F9E7DF).
  textoPie: "#8A5B57",
} as const;

const white = brand.white;
const ink = rosa[600];

// Token names predate Rosa Emma; each keeps its role so every screen picks the
// new look up.
export const colors = {
  // The ground and the header band. Redesign (option 3): the ground is the
  // near-white 50, with the soft blobs of `Ground` in its corners.
  background: rosa[50],
  surface: rosa[50],
  band: rosa[200],
  // Cards, sheets, inputs and the tab bar.
  white,
  card: white,
  // The screen's one strong block: 600 with white text.
  emphasis: ink,
  onEmphasis: white,
  // Secondary blocks: 500 with large white text only.
  medio: rosa[500],
  onMedio: white,
  // Dividers between the rows inside a white card.
  hairline: rosa[100],
  surfaceSubtle: rosa[50],
  rowHover: rosa[50],
  // The primary button and the selected chip or tab: 600 with white labels.
  primary: ink,
  onPrimary: white,
  primaryHover: rosa[500],
  primaryPressed: rosa[500],
  // Soft insets on white: exception pills, notices, the class time box.
  primaryTint: rosa[50],
  primaryWash: rosa[50],
  primaryOnTint: ink,
  primaryDeep: ink,
  // Initials circles.
  secondaryAccent: ink,
  secondaryTint: rosa[50],
  text: ink,
  textSecondary: ink,
  textMuted: ink,
  textSubtle: ink,
  // Outlines (inputs, outlined chips) and the soft inset's 1px rule.
  borderStrong: rosa[400],
  border: rosa[400],
  borderSoft: rosa[200],
  divider: rosa[100],
  rule: rosa[200],
  // States are said with words and weight, never with green, amber or red.
  success: ink,
  successText: ink,
  warning: ink,
  warningText: ink,
  error: ink,
  errorText: ink,
  errorSurface: rosa[50],
  errorDisabledBorder: rosa[400],
  errorDisabledText: ink,
  warningTitle: ink,
  warningBody: ink,
  successTint: rosa[50],
  warningTint: rosa[50],
  warningRule: rosa[400],
  errorTint: rosa[50],
  errorPill: rosa[50],
  neutralTint: rosa[50],
  neutralWash: rosa[50],
  neutralPill: rosa[50],
  accentTint: rosa[50],
  accentWash: rosa[50],
  inkTint: rosa[50],
  // Disabled: 50 with a 400 outline, always with a reason line.
  disabledBackground: rosa[50],
  disabledText: ink,
  iconQuiet: ink,
  // Class-type bars.
  typeReformer: ink,
  typeMat: rosa[300],
  typeCadillac: rosa[500],
  typeOther: rosa[400],
  scrim: "rgba(147,97,93,0.5)",
  // «Cerrar sesión» and its confirmation (follow-up 292): 5.93:1 on white.
  destructivo: brand.destructivo,
  onDestructivo: white,
  // Perfil's footer only (follow-up 293).
  textoPie: brand.textoPie,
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
  frame: 20,
  hero: 24,
  // The header band's lower corners and a sheet's upper corners.
  band: 28,
  pill: 999,
} as const;

const cardShadow = "0 4px 14px -8px rgba(147,97,93,0.35)";

/** The four shadows of the redesign (design/system/tokens.json «rediseno»). */
export const shadows = {
  button: { boxShadow: "0 2px 6px rgba(147,97,93,0.14)" },
  card: { boxShadow: cardShadow },
  hero: { boxShadow: "0 10px 18px -14px rgba(147,97,93,0.9)" },
  /** The floating tab bar, sheets and brief notices. */
  floating: { boxShadow: "0 8px 22px -8px rgba(147,97,93,0.55)" },
  /** Icon discs, day cells and the header's round controls. */
  disc: { boxShadow: "0 2px 6px rgba(147,97,93,0.14)" },
  // A fixed footer: the card shadow, cast upward.
  footer: { boxShadow: "0 -4px 14px -8px rgba(147,97,93,0.35)" },
  sheet: { boxShadow: "0 8px 22px -8px rgba(147,97,93,0.55)" },
  tabBar: { boxShadow: "0 8px 22px -8px rgba(147,97,93,0.55)" },
  toast: { boxShadow: "0 6px 14px -10px rgba(147,97,93,0.6)" },
} as const;

/** The main card's soft gradient, from a tone between 500 and 600 down to 600. No text leans on its light end. */
export const mainCardGradient = { from: "#9C6864", to: rosa[600] } as const;

const cardBox = {
  backgroundColor: colors.card,
  borderColor: rosa[100],
  borderRadius: radii.card,
  borderWidth: 1,
  boxShadow: cardShadow,
} as const;

/** White cards with a soft rosa shadow; the screen's one hero block is 600,
 * radius 24, with white text; the medio block is 500 with large white text. */
export const surfaces = {
  card: cardBox,
  flatCard: cardBox,
  // The main card (rule 12): 600 under a soft gradient from #9C6864; the
  // colour stays as the fallback where the gradient is not drawn.
  emphasis: {
    backgroundColor: colors.emphasis,
    borderRadius: radii.hero,
    ...shadows.hero,
    experimental_backgroundImage: `linear-gradient(150deg, ${mainCardGradient.from} 0%, ${mainCardGradient.to} 60%)`,
  },
  medio: { backgroundColor: colors.medio, borderRadius: radii.card },
  // A soft inset on white: 50 with a 1px 200 rule.
  soft: {
    backgroundColor: rosa[50],
    borderColor: rosa[200],
    borderRadius: 16,
    borderWidth: 1,
  },
} as const;

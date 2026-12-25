import { Polyline } from "react-native-svg";

import { LineIcon } from "./line-icon";
import { colors } from "./tokens";

const points = {
  down: "6,9.5 12,15.5 18,9.5",
  right: "9.5,5 16.5,12 9.5,19",
  up: "6,14.5 12,8.5 18,14.5",
} as const;

/** Where each drawing's right end falls on the 24-unit grid, before its round cap. */
const rightEnd = { down: 18, right: 16.5, up: 18 } as const;

const tones = {
  // Texto tenue: the «Sucursal:» picker of 03, S07, and S13.
  muted: colors.textMuted,
  // Palo de rosa: every tappable card and list row (02, 16, S16…).
  primary: colors.text,
  // Icono tenue: the Perfil menu rows of 18 and S23.
  quiet: colors.iconQuiet,
  // White, on the main card's link (redesign).
  onDark: colors.white,
  onRose: colors.onEmphasis,
  // A link's own arrow on Marfil (344j).
  link: colors.primary,
} as const;

/** The frames' row chevron (MOB-041): 16 pt, stroke 1.7, hidden from screen readers. */
export function Chevron({
  direction = "right",
  flush = false,
  size = 16,
  strokeWidth = 1.7,
  testID = "chevron",
  tone = "primary",
}: {
  direction?: keyof typeof points;
  /** Last in a row between lines: the tip, not its transparent box, ends with the line (344u). */
  flush?: boolean;
  size?: number;
  /** The boards' row arrows are 1.7 (follow-up 375); a mistake row and the phone's country are 1.8. */
  strokeWidth?: number;
  testID?: string;
  tone?: keyof typeof tones;
}) {
  const blank = ((24 - rightEnd[direction] - strokeWidth / 2) / 24) * size;
  return (
    <LineIcon
      color={tones[tone]}
      size={size}
      strokeWidth={strokeWidth}
      style={flush ? { marginRight: -blank } : undefined}
      testID={testID}
    >
      <Polyline points={points[direction]} testID={`${testID}-${direction}`} />
    </LineIcon>
  );
}

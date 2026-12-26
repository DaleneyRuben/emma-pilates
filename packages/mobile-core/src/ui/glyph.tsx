import type { StyleProp, ViewStyle } from "react-native";
import { Circle, Ellipse, Line, Path, Polyline, Rect } from "react-native-svg";

import { LineIcon } from "./line-icon";
import { colors } from "./tokens";

// The frames' small line icons on their 24-unit grid (follow-up 70, MOB-039,
// MOB-041, MOB-042): one shape per name, drawn by `Glyph`.
export const glyphShapes = {
  // The v2 notice row's warning (follow-up 225 §7).
  alert: (
    <>
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M12 8v5M12 16.5v.5" />
    </>
  ),
  // Kit `info` (C12i rules line, C02f3, C12k3): the dot on top, never the alert.
  info: (
    <>
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M12 11v5.5M12 7.5v.3" />
    </>
  ),
  // C02i3: Inicio's offline notice.
  wifi: (
    <Path d="M4 9.5c4.7-4.3 11.3-4.3 16 0M7 13c3-2.6 7-2.6 10 0M10 16.3c1.2-1 2.8-1 4 0M12 19.3v.2" />
  ),
  bell: <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4" />,
  calendar: (
    <>
      <Rect height={15} rx={2.5} width={17} x={3.5} y={5.5} />
      <Line x1={3.5} x2={20.5} y1={10} y2={10} />
      <Line x1={8} x2={8} y1={3.5} y2={7} />
      <Line x1={16} x2={16} y1={3.5} y2={7} />
    </>
  ),
  // C28 «Sin límite de clases por semana»: the kit's calendar with its days.
  calendarDots: (
    <>
      <Rect height={15} rx={3} width={16} x={4} y={5} />
      <Path d="M4 10h16M8 14h2M12 14h2M16 14h0" />
    </>
  ),
  // C28 «Cancela hasta…»: one arrow that turns back.
  back: <Path d="M3 12a9 9 0 1 0 3-6.7M3 4v4.5h4.5" />,
  // E-D01: «Asistencia por revisar», a clipboard with a check.
  clipboardCheck: (
    <>
      <Rect height={16} rx={2} width={13} x={5.5} y={4.5} />
      <Path d="M9.5 4.5v-1h5v1" />
      <Path d="M9 13l2 2 4-4" />
    </>
  ),
  // C2 C: a cancelled class's notice.
  calendarX: (
    <>
      <Rect height={15} rx={2.5} width={17} x={3.5} y={5.5} />
      <Line x1={3.5} x2={20.5} y1={10} y2={10} />
      <Line x1={8} x2={8} y1={3.5} y2={7} />
      <Line x1={16} x2={16} y1={3.5} y2={7} />
      <Path d="M10 13.5l4 4M14 13.5l-4 4" />
    </>
  ),
  // S10 QR receipt card (design follow-up 254 § 2).
  camera: (
    <>
      <Path d="M4 8h3.5l1.5-2.5h6L16.5 8H20v11H4z" />
      <Circle cx={12} cy={13} r={3.5} />
    </>
  ),
  card: (
    <>
      <Rect height={15} rx={2.5} width={17} x={3.5} y={5.5} />
      <Line x1={3.5} x2={20.5} y1={10} y2={10} />
    </>
  ),
  // 11's confirmed payment (follow-up 111), the check the icon row draws.
  check: <Polyline points="4.5,12.5 9.5,17.5 19.5,7" />,
  // Kit `heart` (audit row 22): «Invita a una amiga».
  heart: (
    <Path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.5 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />
  ),
  clock: (
    <>
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M12 7.5V12l3.5 2" />
    </>
  ),
  credit: (
    <>
      <Rect height={12} rx={2.5} width={17} x={3.5} y={6.5} />
      <Line x1={3.5} x2={20.5} y1={11} y2={11} />
    </>
  ),
  // 11's rejected payment (follow-up 111).
  cross: (
    <>
      <Line x1={6.5} x2={17.5} y1={6.5} y2={17.5} />
      <Line x1={17.5} x2={6.5} y1={6.5} y2={17.5} />
    </>
  ),
  // Follow-up 92's password eye (MOB-059): open while the field is hidden.
  eye: (
    <>
      <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <Circle cx={12} cy={12} r={3} />
    </>
  ),
  eyeOff: (
    <>
      <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <Circle cx={12} cy={12} r={3} />
      <Line x1={4} x2={20} y1={4} y2={20} />
    </>
  ),
  // Kit `hourglass` (C11's pending payment): two curved bulbs between caps.
  hourglass: <Path d="M7 4h10M7 20h10M8 4c0 4 4 5 4 8s-4 4-4 8M16 4c0 4-4 5-4 8s4 4 4 8" />,
  // Idea 16: the request for a Google review.
  star: <Path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4L12 16.3 7.2 18.9l1-5.4-4-3.8 5.4-.7z" />,
  leaf: (
    <>
      <Path d="M5.5 18.5c0-7.5 5-12.5 13-13.5-.6 8.3-5.6 13.5-13 13.5z" />
      <Path d="M5.5 18.5l6.5-6.5" />
    </>
  ),
  // 02's disabled shortcut (MOB-041).
  lock: (
    <>
      <Rect height={9.5} rx={2.5} width={14} x={5} y={10.5} />
      <Path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  // «Enviar comentarios» on 18 (REL-012): a speech bubble.
  message: (
    <Path d="M6.5 5h11a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-6l-4.5 3.5v-3.5h-.5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" />
  ),
  // Kit `lapiz`: «Editar» beside a code.
  pencil: (
    <Path d="M4.5 19.5l1-4.2L16 4.8a1.8 1.8 0 0 1 2.5 0l.7.7a1.8 1.8 0 0 1 0 2.5L8.7 18.5z" />
  ),
  // 18's «Cambiar contraseña» row.
  password: (
    <>
      <Rect height={10.5} rx={2.5} width={16} x={4} y={10} />
      <Path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" />
    </>
  ),
  person: (
    <>
      <Circle cx={12} cy={8} r={4} />
      <Path d="M4.5 20c1.4-3.4 4.2-5 7.5-5s6.1 1.6 7.5 5" />
    </>
  ),
  // Redesign: «Editar» on Perfil (kit `pen`).
  pen: <Path d="M4 20l1-4L16 5l3 3L8 19z" />,
  pin: (
    <>
      <Circle cx={12} cy={10} r={3} />
      <Path d="M12 21c4.5-4.7 6.5-7.7 6.5-10.6A6.5 6.5 0 0 0 5.5 10.4C5.5 13.3 7.5 16.3 12 21z" />
    </>
  ),
  trend: <Polyline points="4,16 9,10.5 13,14 20,6.5" />,
  // Follow-up 339a (E-M01p): «Lo que ganaste por mes».
  bars: <Path d="M4.5 19.5h15M7.5 16v-5M12 16V6.5M16.5 16v-7.5" />,
  // The client v2 boards (follow-up 227).
  copy: (
    <>
      <Rect height={12} rx={2} width={12} x={8} y={8} />
      <Path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" />
    </>
  ),
  document: (
    <>
      <Rect height={17} rx={2} width={14} x={5} y={3.5} />
      <Path d="M9 8h6M9 12h6M9 16h3" />
    </>
  ),
  // ADR-0112 on iOS: the offer and «Entrar con Face ID» (canvas iOS-3, iOS-4).
  faceId: (
    <Path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9.5v1.5M15 9.5v1.5M12 9.5v3.5h-1M9 15.5c1.8 1.4 4.2 1.4 6 0" />
  ),
  // Biometric opt-in: the sign-in offer, Perfil's switch and the unlock
  // (lucide «fingerprint», ISC licence; follow-up 377).
  fingerprint: (
    <Path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4M14 13.12c0 2.38 0 6.38-1 8.88M17.29 21.02c.12-.6.43-2.3.5-3.02M2 12a10 10 0 0 1 18-6M2 16h.01M21.8 16c.2-2 .131-5.354 0-6M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2M8.65 22c.21-.66.45-1.32.57-2M9 6.8a6 6 0 0 1 9 5.2v2" />
  ),
  // A gift, for the free class a friend gives (walkthrough n.º 22, C02j).
  gift: (
    <>
      <Rect height={11} rx={1} width={16} x={4} y={9} />
      <Path d="M4 13h16M12 9v11M12 9c-2-4-6-4-6-1s6 1 6 1 6 2 6-1-4-3-6 1" />
    </>
  ),
  flame: (
    <Path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.5 1 2.5 2 3 0-3.5.5-6 1-8.5z" />
  ),
  health: (
    <>
      <Path d="M12 21c-4-2.5-7-6-7-10a7 7 0 0 1 14 0c0 4-3 7.5-7 10z" />
      <Path d="M12 8v6M9 11h6" />
    </>
  ),
  image: (
    <>
      <Rect height={16} rx={2} width={16} x={4} y={4} />
      <Circle cx={9} cy={9.5} r={1.5} />
      <Path d="M20 15l-4.5-4.5L6 20" />
    </>
  ),
  // Kit `out` (audit row 29): the door on the right, the arrow leaving left.
  logout: <Path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14M10 8l-4 4 4 4M6 12h9" />,
  mail: (
    <>
      <Rect height={13} rx={2.5} width={18} x={3} y={5.5} />
      <Path d="M3.5 7l8.5 6 8.5-6" />
    </>
  ),
  personAdd: (
    <>
      <Circle cx={9} cy={8} r={3.5} />
      <Path d="M3 20c.8-3.5 3.2-5.5 6-5.5s5.2 2 6 5.5M18 8v6M15 11h6" />
    </>
  ),
  phone: (
    <>
      <Rect height={18} rx={2.5} width={11} x={6.5} y={3} />
      <Path d="M11 17.5h2" />
    </>
  ),
  receipt: (
    <>
      <Path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z" />
      <Path d="M9 8h6M9 12h6" />
    </>
  ),
  refresh: (
    <Path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5" />
  ),
  share: (
    <Path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13" />
  ),
  // Kit `money` (audit E17, E19): the bill of Historial de pagos and Sueldos.
  money: (
    <>
      <Rect height={11} rx={2.5} width={18} x={3} y={6.5} />
      <Circle cx={12} cy={12} r={2.5} />
      <Path d="M6.5 9.5v5M17.5 9.5v5" />
    </>
  ),
  // 8D (owner, 2026-12-24): «Caja de hoy» and «Clientas» on the Administrator's Inicio.
  coins: (
    <>
      <Ellipse cx={12} cy={6.5} rx={7} ry={2.8} />
      <Path d="M5 6.5v11c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-11M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8" />
    </>
  ),
  people: (
    <>
      <Circle cx={9} cy={8.5} r={3} />
      <Path d="M3.5 19c.6-3 2.7-4.5 5.5-4.5s4.9 1.5 5.5 4.5M15.5 5.8a3 3 0 0 1 0 5.4M17 14.8c1.9.5 3.1 1.9 3.5 4.2" />
    </>
  ),
  // 17B (owner, 2026-12-24): «Pagué algo con la caja».
  bag: <Path d="M6 8.5h12l1 11.5H5zM9 8.5V7a3 3 0 0 1 6 0v1.5" />,
  // Back to the answers, inside a sheet (17B).
  chevronLeft: <Polyline points="15,5 8,12 15,19" />,
  // Kit `qr` (audit E18): «Tu QR de cobro».
  qr: (
    <>
      <Rect height={6} rx={1} width={6} x={4} y={4} />
      <Rect height={6} rx={1} width={6} x={14} y={4} />
      <Rect height={6} rx={1} width={6} x={4} y={14} />
      <Path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM20 14v.5M14 20v-.5" />
    </>
  ),
  // Kit `tool` (audit E19): Fallas de equipos.
  tool: <Path d="M14.5 6a4 4 0 0 0-5 5L4 16.5 7.5 20l5.5-5.5a4 4 0 0 0 5-5L15.5 12 12 8.5z" />,
  // Kit `search` (board C01b9's country search, audit row 27).
  search: (
    <>
      <Circle cx={11} cy={11} r={6.5} />
      <Path d="M16 16l4.5 4.5" />
    </>
  ),
  // Follow-up 346: a freeze, «Pausa» to people; the clock's circle.
  circlePause: (
    <>
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M10 9v6M14 9v6" />
    </>
  ),
  // Perfil's «Política de privacidad» (walkthrough n.º 16, C18): a shield
  // with a check, never the padlock (lucide shield-check).
  shield: (
    <>
      <Path d="M12 3.5l7 2.5v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
      <Polyline points="9,12 11.2,14.2 15.5,9.8" />
    </>
  ),
  // Kit `sun` (30-planes, audit row 29): eight short rays round the disc.
  sun: (
    <>
      <Circle cx={12} cy={12} r={3.8} />
      <Path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M18 6l-1.4 1.4M7.4 16.6L6 18" />
    </>
  ),
  tag: (
    <>
      <Path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9z" />
      <Circle cx={8.5} cy={8.5} r={1.5} />
    </>
  ),
  // Walkthrough n.º 10 (C19c): the swipe's «Borrar».
  trash: <Path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  // Kit `UNDO` (25-mis-reservas, audit row 29): the arrow back over its bend.
  undo: <Path d="M8.5 5L4.5 9l4 4M4.5 9h9.5a5 5 0 0 1 0 10H11" />,
  // Follow-up 331: two bars, a Plan on hold (S3, C2, C3, C6).
  pause: <Path d="M9 6v12M15 6v12" />,
  // Kit `upload`: an arrow over a flat line (C10, C10u2).
  upload: <Path d="M12 16V5M8 9l4-4 4 4M5 19h14" />,
  /** «Guardar QR» on the payment (follow-up 361): an arrow into a tray. */
  save: (
    <Path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M4.5 15v3.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V15" />
  ),
  /** «Ampliar» on the QR (follow-up 361). */
  expand: <Path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
  // E-D36 «Guardar en fotos».
  download: <Path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14" />,
  // Follow-up 332 («El estudio», «Cómo funciona el estudio», bienvenida).
  store: <Path d="M4 10l1.5-5h13L20 10M4 10v9h16v-9M4 10h16M10 19v-5h4v5" />,
  sock: (
    <>
      <Path d="M9 3h6v8l3.5 3.5a3.2 3.2 0 0 1-4.5 4.5L8.5 13.5A3 3 0 0 1 9 12z" />
      <Path d="M9 7h6" />
    </>
  ),
  walk: (
    <>
      <Circle cx={13} cy={4.5} r={1.8} />
      <Path d="M8 21l3-6 3 2v5M10 10l3-3 3 4h3M7 12l3-2" />
    </>
  ),
  chat: <Path d="M5 19l1.3-3.6A7.5 7.5 0 1 1 9 18.4z" />,
  // E-C14, E-C20, E-K02: calling a Client, and WhatsApp's own mark.
  handset: (
    <Path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
  ),
  whatsapp: (
    <>
      <Path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.7z" />
      <Path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z" />
    </>
  ),
  list: <Path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
} as const;

export type GlyphName = keyof typeof glyphShapes;

/** One of the frames' line icons, Palo de rosa at stroke 1.3 unless told otherwise. */
export function Glyph({
  color = colors.primary,
  name,
  size,
  strokeWidth = 1.3,
  style,
  testID = `glyph-${name}`,
}: {
  color?: string;
  name: GlyphName;
  size: number;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  return (
    <LineIcon color={color} size={size} strokeWidth={strokeWidth} style={style} testID={testID}>
      {glyphShapes[name]}
    </LineIcon>
  );
}

import Svg, { Circle, Path, Rect } from "react-native-svg";

// The v2 staff tab bar's line icons (design/staff/phone, follow-up 225 §8).
const shapes = {
  agenda: (
    <>
      <Rect height="15" rx="2.5" width="17" x="3.5" y="5" />
      <Path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  // Board N05 (audit E17): Disponibilidad is the clock.
  availability: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M12 7.5V12l3 2" />
    </>
  ),
  // Redesign (kit `lock`): Caja is a padlock, as every assistant board draws it.
  cash: (
    <>
      <Rect height="10" rx="2.5" width="14" x="5" y="10.5" />
      <Path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  clients: (
    <>
      <Circle cx="9" cy="8" r="3.5" />
      <Path d="M3 20c.8-3.5 3.2-5.5 6-5.5s5.2 2 6 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c1.6.7 2.6 2.6 3 5.5" />
    </>
  ),
  contacts: (
    <>
      <Path d="M4.5 5.5h15v10h-9l-4.5 4v-4h-1.5z" />
      <Path d="M8.5 10.5h7" />
    </>
  ),
  // Boards E-D01, E-M01 (audit E17): Pagos and Mis pagos are the bill (kit `money`).
  pay: (
    <>
      <Rect height="11" rx="2.5" width="18" x="3" y="6.5" />
      <Circle cx="12" cy="12" r="2.5" />
      <Path d="M6.5 9.5v5M17.5 9.5v5" />
    </>
  ),
  payments: (
    <>
      <Rect height="11" rx="2.5" width="18" x="3" y="6.5" />
      <Circle cx="12" cy="12" r="2.5" />
      <Path d="M6.5 9.5v5M17.5 9.5v5" />
    </>
  ),
  profile: (
    <>
      <Circle cx="12" cy="8.5" r="3.5" />
      <Path d="M5 20c1-3.6 3.8-5.5 7-5.5s6 1.9 7 5.5" />
    </>
  ),
  schedule: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M12 7.5V12l3 2" />
    </>
  ),
  // The Assistant's «Hoy» (E7): the calendar with today's square marked.
  today: (
    <>
      <Rect height="15" rx="2.5" width="17" x="3.5" y="5" />
      <Path d="M3.5 10h17M8 3v4M16 3v4" />
      <Rect height="3.5" rx="0.8" width="3.5" x="7.5" y="13" />
    </>
  ),
} as const;

export type StaffTabIconName = keyof typeof shapes;

export function StaffTabIcon({
  color,
  focused,
  name,
}: {
  color: string;
  focused: boolean;
  name: StaffTabIconName;
}) {
  return (
    <Svg
      accessibilityElementsHidden
      fill="none"
      height={22}
      importantForAccessibility="no-hide-descendants"
      stroke={color}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={focused ? 1.6 : 1.5}
      testID={`staff-tab-icon-${name}`}
      viewBox="0 0 24 24"
      width={22}
    >
      {shapes[name]}
    </Svg>
  );
}

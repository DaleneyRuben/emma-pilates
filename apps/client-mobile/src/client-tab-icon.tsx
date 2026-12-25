import Svg, { Circle, Path, Rect } from "react-native-svg";

// The boards' tab bar icons (follow-up 375); React Navigation passes the focused or idle tint.
const shapes = {
  home: <Path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z" />,
  booking: (
    <>
      <Rect height="15" rx="3" width="16" x="4" y="5" />
      <Path d="M4 10h16M9 3v4M15 3v4" />
    </>
  ),
  bookings: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M12 7.5V12l3 2" />
    </>
  ),
  profile: (
    <>
      <Circle cx="12" cy="8" r="3.5" />
      <Path d="M5 20c.8-3.6 3.5-5.5 7-5.5s6.2 1.9 7 5.5" />
    </>
  ),
} as const;

export type ClientTabIconName = keyof typeof shapes;

export function ClientTabIcon({ color, name }: { color: string; name: ClientTabIconName }) {
  return (
    <Svg
      accessibilityElementsHidden
      fill="none"
      height={22}
      importantForAccessibility="no-hide-descendants"
      stroke={color}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.7}
      testID={`client-tab-icon-${name}`}
      viewBox="0 0 24 24"
      width={22}
    >
      {shapes[name]}
    </Svg>
  );
}

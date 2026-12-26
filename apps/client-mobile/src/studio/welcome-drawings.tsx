import { brand } from "@pilates/mobile-core";
import type { ReactElement } from "react";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";

const ink = brand.rosaProfundo;

/** One sock, the 6C sheet's, `dx` and `dy` away from its place. */
function Sock({ dots, dx, dy, fill }: { dots: string; dx: number; dy: number; fill: string }) {
  const at = (x: number, y: number) => `${x + dx} ${y + dy}`;
  return (
    <>
      <Path
        d={`M${at(34, 16)}h25v34c0 5 3 8 8 11l11 7c7 5 8 13 3 18-4 4-11 4-17 1L${at(40, 74)}c-5-3-7-7-7-13z`}
        fill={fill}
      />
      <Path d={`M${at(34, 16)}h25v11H${34 + dx}z`} fill={brand.white} />
      <Path d={`M${at(34, 60)}c6 0 11 4 12 11l-6 3c-5-3-7-7-7-13z`} fill={brand.white} />
      {[
        [54, 77],
        [61, 81],
        [68, 83.5],
        [61, 74],
        [68, 77],
        [75, 79.5],
      ].map(([x = 0, y = 0]) => (
        <Circle cx={x + dx} cy={y + dy} fill={dots} key={`${x}-${y}`} r={2.1} stroke="none" />
      ))}
    </>
  );
}

const drawings = {
  calendar: (
    <>
      <Rect fill={brand.white} height={60} rx={10} width={66} x={17} y={22} />
      <Path d="M17 40V32a10 10 0 0 1 10-10h46a10 10 0 0 1 10 10v8z" fill={brand.outline} />
      <Path d="M34 15v13M66 15v13" strokeWidth={3} />
      <Path d="M36 61a14 14 0 1 0 5-10.5M41 43.5v7.5h7.5" strokeWidth={3} />
    </>
  ),
  clock: (
    <>
      <Circle cx={50} cy={50} fill={brand.outline} r={36} />
      <Circle cx={50} cy={50} fill={brand.white} r={27} />
      <Path d="M50 50V23a27 27 0 0 0-23.4 13.5z" fill={brand.rosaEmpolvado} stroke="none" />
      <Circle cx={50} cy={50} r={27} />
      <Path d="M50 27v3M50 70v3M27 50h3M70 50h3" />
      <Line strokeWidth={3} x1={50} x2={50} y1={50} y2={33} />
      <Line strokeWidth={3} x1={50} x2={36.5} y1={50} y2={42} />
      <Circle cx={50} cy={50} fill={ink} r={2.6} />
    </>
  ),
  socks: (
    <>
      <Sock dots={ink} dx={-12} dy={-3} fill={brand.rosaEmpolvado} />
      <Sock dots={brand.white} dx={6} dy={3} fill={brand.outline} />
    </>
  ),
} satisfies Record<string, ReactElement>;

export type WelcomeDrawingName = keyof typeof drawings;

/** What a step of the welcome speaks of, in the friends' own line and colours. */
export function WelcomeDrawing({ name, size }: { name: WelcomeDrawingName; size: number }) {
  return (
    <Svg
      fill="none"
      height={size}
      stroke={ink}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      testID={`welcome-${name}`}
      viewBox="0 0 100 100"
      width={size}
    >
      {drawings[name]}
    </Svg>
  );
}

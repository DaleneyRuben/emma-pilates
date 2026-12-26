import type { ComponentType, ReactNode, SVGProps } from "react";

export type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
  size?: number;
};
export type Icon = ComponentType<IconProps>;

const icon = (drawing: ReactNode): Icon =>
  function BoardIcon({ size = 24, ...props }) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...props}
      >
        {drawing}
      </svg>
    );
  };

/**
 * The boards' own icons (docs/design/redesign/kit/base.cjs), one 1.7 line.
 * Their names are lucide's, which still draws the few the boards lack.
 */
export const House = icon(
  <path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z" />,
);
export const Clock = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </>,
);
export const CalendarDays = icon(
  <>
    <rect x="4" y="5" width="16" height="15" rx="3" />
    <path d="M4 10h16M9 3v4M15 3v4" />
  </>,
);
export const CalendarX = icon(
  <>
    <rect x="4" y="5" width="16" height="15" rx="3" />
    <path d="M4 10h16M9 3v4M15 3v4M10 13l4 4M14 13l-4 4" />
  </>,
);
export const Users = icon(
  <>
    <circle cx="9" cy="8.5" r="3" />
    <path d="M3.5 19c.6-3 2.7-4.5 5.5-4.5s4.9 1.5 5.5 4.5M15.5 5.8a3 3 0 0 1 0 5.4M17 14.8c1.9.5 3.1 1.9 3.5 4.2" />
  </>,
);
export const MapPin = icon(
  <>
    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z" />
    <circle cx="12" cy="10" r="2.2" />
  </>,
);
export const ChevronRight = icon(<path d="M9 5l7 7-7 7" />);
export const ChevronLeft = icon(<path d="M15 5l-7 7 7 7" />);
export const ChevronDown = icon(<path d="M5 9l7 7 7-7" />);
export const Leaf = icon(
  <path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14zM5 19l8-8" />,
);
export const Heart = icon(
  <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.5 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />,
);
export const FileText = icon(
  <>
    <rect x="5.5" y="3.5" width="13" height="17" rx="2.5" />
    <path d="M9 8.5h6M9 12h6M9 15.5h3.5" />
  </>,
);
export const Lock = icon(
  <>
    <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
  </>,
);
export const Check = icon(<path d="M5 12.5l4.5 4.5L19 7.5" />);
export const Pencil = icon(<path d="M4 20l1-4L16 5l3 3L8 19z" />);
export const X = icon(<path d="M6 6l12 12M18 6L6 18" />);
export const Plus = icon(<path d="M12 5v14M5 12h14" />);
export const Search = icon(
  <>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </>,
);
export const ZoomIn = icon(
  <>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5M11 8.5v5M8.5 11h5" />
  </>,
);
export const Mail = icon(
  <>
    <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
    <path d="M4 7.5l8 6 8-6" />
  </>,
);
export const CircleAlert = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5v5.5M12 16.2v.3" />
  </>,
);
export const Info = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11v5.5M12 7.5v.3" />
  </>,
);
export const QrCode = icon(
  <>
    <rect x="4" y="4" width="6" height="6" rx="1" />
    <rect x="14" y="4" width="6" height="6" rx="1" />
    <rect x="4" y="14" width="6" height="6" rx="1" />
    <path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM20 14v.5M14 20v-.5" />
  </>,
);
export const Banknote = icon(
  <>
    <rect x="3" y="6.5" width="18" height="11" rx="2.5" />
    <circle cx="12" cy="12" r="2.5" />
    <path d="M6.5 9.5v5M17.5 9.5v5" />
  </>,
);
export const Bell = icon(
  <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4" />,
);
export const CirclePause = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M10 9v6M14 9v6" />
  </>,
);
export const Gift = icon(
  <>
    <rect x="4" y="10" width="16" height="10" rx="2" />
    <path d="M3 7h18v3H3zM12 7v13M12 7c-1.5-3.5-5.5-3-4.5 0M12 7c1.5-3.5 5.5-3 4.5 0" />
  </>,
);
export const LogOut = icon(
  <path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14M10 8l-4 4 4 4M6 12h9" />,
);
export const Upload = icon(<path d="M12 16V5M8 9l4-4 4 4M5 19h14" />);
export const Trash2 = icon(
  <path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7M10 11v5M14 11v5" />,
);
export const MessageSquare = icon(
  <path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.5 3.5V16.5a2 2 0 0 1-2-2z" />,
);
export const Wifi = icon(
  <path d="M4 9.5c4.7-4.3 11.3-4.3 16 0M7 13c3-2.6 7-2.6 10 0M10 16.3c1.2-1 2.8-1 4 0M12 19.3v.2" />,
);
export const Wrench = icon(
  <path d="M14.5 6a4 4 0 0 0-5 5L4 16.5 7.5 20l5.5-5.5a4 4 0 0 0 5-5L15.5 12 12 8.5z" />,
);
export const ChartColumn = icon(
  <path d="M4.5 19.5h15M7.5 16v-5M12 16V6.5M16.5 16v-7.5" />,
);
export const Star = icon(
  <path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4L12 16.3 7.2 18.9l1-5.4-4-3.8 5.4-.7z" />,
);
export const Flag = icon(<path d="M6 20.5V4.5M6 5h11l-2.5 4 2.5 4H6" />);
export const Download = icon(<path d="M12 4v11M8 11l4 4 4-4M5 19h14" />);
// Ajustes: a ring with eight short rays.
export const Settings = icon(
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6" />
  </>,
);
export const Ellipsis = icon(
  <>
    <circle cx="5.5" cy="12" r="1.3" />
    <circle cx="12" cy="12" r="1.3" />
    <circle cx="18.5" cy="12" r="1.3" />
  </>,
);
export const Package = icon(
  <path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" />,
);
export const RefreshCw = icon(<path d="M19 12a7 7 0 1 1-2.1-5M19 4.5v4h-4" />);
export const User = icon(
  <>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20c.8-3.6 3.5-5.5 7-5.5s6.2 1.9 7 5.5" />
  </>,
);
export const Filter = icon(<path d="M4 6h16M7 12h10M10 18h4" />);
export const Eye = icon(
  <>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.8" />
  </>,
);
export const Camera = icon(
  <>
    <rect x="3.5" y="7" width="17" height="12.5" rx="2.5" />
    <circle cx="12" cy="13" r="3.2" />
    <path d="M9 7l1.2-2.5h3.6L15 7" />
  </>,
);
/** Six dots: what takes a card to move it. */
export const Grip = icon(
  <g fill="currentColor" stroke="none">
    <circle cx="9" cy="6" r="1.6" />
    <circle cx="15" cy="6" r="1.6" />
    <circle cx="9" cy="12" r="1.6" />
    <circle cx="15" cy="12" r="1.6" />
    <circle cx="9" cy="18" r="1.6" />
    <circle cx="15" cy="18" r="1.6" />
  </g>,
);

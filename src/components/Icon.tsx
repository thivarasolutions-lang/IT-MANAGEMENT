import type { ReactNode, SVGProps } from "react";

const paths = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
    </>
  ),
  building: (
    <>
      <path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5V21" />
      <path d="M15 9h3.5A1.5 1.5 0 0 1 20 10.5V21M2.5 21h19" />
      <path d="M8 8h3M8 12h3M8 16h3M18 13h.01M18 17h.01" />
    </>
  ),
  assets: (
    <>
      <rect x="6.5" y="6.5" width="11" height="11" rx="2.5" />
      <path d="M9.5 2.5v3M14.5 2.5v3M9.5 18.5v3M14.5 18.5v3M2.5 9.5h3M2.5 14.5h3M18.5 9.5h3M18.5 14.5h3" />
      <rect x="10" y="10" width="4" height="4" rx="1" />
    </>
  ),
  monitor: (
    <>
      <rect x="2.5" y="4" width="19" height="13" rx="2.5" />
      <path d="M8.5 21h7M12 17v4" />
    </>
  ),
  printer: (
    <>
      <path d="M7 8V3.5h10V8" />
      <rect x="3" y="8" width="18" height="8.5" rx="2" />
      <path d="M7 14h10v6.5H7z" />
      <path d="M17.5 11h.01" />
    </>
  ),
  wifi: (
    <>
      <path d="M3.5 9.5a13 13 0 0 1 17 0M6.5 12.5a8.6 8.6 0 0 1 11 0M9.5 15.5a4.3 4.3 0 0 1 5 0" />
      <circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  battery: (
    <>
      <rect x="2.5" y="7.5" width="17" height="9" rx="2.5" />
      <path d="M22 10.5v3M6 10.5v3" />
      <path d="M11.8 9.4 9.7 12h2.6l-1.4 2.6 4-3.4h-2.6l1.1-1.8z" fill="currentColor" stroke="none" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V3.5M7 8.5l5-5 5 5" />
      <path d="M4 14.5v3.5A2.5 2.5 0 0 0 6.5 20.5h11A2.5 2.5 0 0 0 20 18v-3.5" />
    </>
  ),
  download: (
    <>
      <path d="M12 3.5V16M7 11l5 5 5-5" />
      <path d="M4 14.5v3.5A2.5 2.5 0 0 0 6.5 20.5h11A2.5 2.5 0 0 0 20 18v-3.5" />
    </>
  ),
  receipt: (
    <>
      <path d="M5 21V4.5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1V21l-2.4-1.6L14.2 21l-2.2-1.6L9.8 21l-2.4-1.6L5 21Z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </>
  ),
  transfer: (
    <>
      <path d="M4 7.5h15M15.5 4 19 7.5 15.5 11" />
      <path d="M20 16.5H5M8.5 13 5 16.5 8.5 20" />
    </>
  ),
  wrench: (
    <>
      <path d="M14.5 6.5a4.5 4.5 0 0 0-6.1 5.4L3 17.3a2 2 0 1 0 2.8 2.8l5.4-5.4a4.5 4.5 0 0 0 5.4-6.1l-2.6 2.6-2.7-.2-.2-2.7 2.4-2.4Z" />
    </>
  ),
  boxes: (
    <>
      <path d="M8.5 3.5 12 5.3l3.5-1.8L19.5 5.6v4.2l-3.5 1.8v4.2L12 17.6l-4-1.8V11.6L4.5 9.8V5.6L8.5 3.5Z" />
      <path d="M8.5 3.5 12 5.4l-3.5 1.9L5 5.4l3.5-1.9ZM12 5.4v3.7M16 5.4l3.5 2M16 5.4v3.7M12 13.4l-4-1.8M12 13.4l4-1.8" />
    </>
  ),
  cart: (
    <>
      <path d="M3 3.5h2.3l2 11.2a2 2 0 0 0 2 1.7h7.8a2 2 0 0 0 2-1.6L21 7.5H6" />
      <circle cx="9.3" cy="20" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="17.8" cy="20" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 20 6v5.8c0 4.3-3.4 7.7-8 9.2-4.6-1.5-8-4.9-8-9.2V6l8-3Z" />
      <path d="m8.7 12 2.2 2.2 4.4-4.4" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V4M4 20h16" />
      <path d="M7.5 15.5v-4M11.5 15.5V8M15.5 15.5v-6M19.5 15.5V6" />
    </>
  ),
  bell: (
    <>
      <path d="M18 9a6 6 0 1 0-12 0c0 5-2 6.5-2 6.5h16S18 14 18 9Z" />
      <path d="M10 19a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
      <path d="M16 5.2a3.2 3.2 0 0 1 0 5.9M17.5 14.4A5.5 5.5 0 0 1 20.5 20" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5 20.5a7 7 0 0 1 14 0" />
    </>
  ),
  scroll: (
    <>
      <path d="M5 4h12.5a2.5 2.5 0 0 1 2.5 2.5v12a2 2 0 0 0 2 2H8a3 3 0 0 1-3-3V4Z" />
      <path d="M5 4a2 2 0 0 0-2 2v1.5h2M9 8h7M9 12h7M9 16h4" />
    </>
  ),
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  plus: <path d="M12 4.5v15M4.5 12h15" />,
  minus: <path d="M4.5 12h15" />,
  "arrow-right": <path d="M4 12h16m-6.5-6.5L20 12l-6.5 6.5" />,
  "arrow-left": <path d="M20 12H4m6.5-6.5L4 12l6.5 6.5" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m5.5 5.5 13 13M18.5 5.5l-13 13" />,
  logout: (
    <>
      <path d="M14.5 8V5.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2V16" />
      <path d="M9.5 12h11m-3.5-3.5L20.5 12 17 15.5" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3.5c.6 3.6 1.9 4.9 5.5 5.5-3.6.6-4.9 1.9-5.5 5.5-.6-3.6-1.9-4.9-5.5-5.5 3.6-.6 4.9-1.9 5.5-5.5Z" />
      <path d="M18.5 14.5c.3 2 1.1 2.8 3.1 3.1-2 .3-2.8 1.1-3.1 3.1-.3-2-1.1-2.8-3.1-3.1 2-.3 2.8-1.1 3.1-3.1Z" />
      <path d="M5 15.5c.25 1.6.9 2.25 2.5 2.5-1.6.25-2.25.9-2.5 2.5-.25-1.6-.9-2.25-2.5-2.5 1.6-.25 2.25-.9 2.5-2.5Z" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3.5 21 20H3L12 3.5Z" />
      <path d="M12 9.5v5M12 17.5h.01" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3.2 2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M8 3v4M16 3v4M3.5 10h17M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 6.5" />,
  "chevron-down": <path d="m6 9.5 6 6 6-6" />,
  file: (
    <>
      <path d="M6 3.5h7l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 20V5a1.5 1.5 0 0 1 1-1.5Z" />
      <path d="M13 3.5v5h5M9 13h6M9 17h6" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  "eye-off": (
    <>
      <path d="M4 4l16 16M9.9 5.8A9.5 9.5 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.2 4.1M6.3 7.4A16.5 16.5 0 0 0 2.5 12S6 18.5 12 18.5a9.6 9.6 0 0 0 4.1-.9" />
      <path d="M10 10a2.8 2.8 0 0 0 4 4" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="10.5" rx="2.5" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10M12 14.5v2" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11.5A8 8 0 0 0 6.3 6M4 12.5A8 8 0 0 0 17.7 18" />
      <path d="M20 4.5v7h-7M4 19.5v-7h7" />
    </>
  ),
  external: (
    <>
      <path d="M14 4h6v6M20 4l-8.5 8.5" />
      <path d="M19 14v4.5A2.5 2.5 0 0 1 16.5 21h-11A2.5 2.5 0 0 1 3 18.5v-11A2.5 2.5 0 0 1 5.5 5H10" />
    </>
  ),
  filter: <path d="M3.5 5.5h17l-6.5 7.4v5.6l-4 2v-7.6L3.5 5.5Z" />,
  server: (
    <>
      <rect x="3" y="4" width="18" height="7" rx="2" />
      <rect x="3" y="13" width="18" height="7" rx="2" />
      <path d="M7 7.5h.01M7 16.5h.01M11 7.5h5M11 16.5h5" />
    </>
  ),
  package: (
    <>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
      <path d="m4 7.5 8 4.5 8-4.5M12 12v9M8 5.2l8 4.5" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  arrowUpRight: <path d="M7 17 17 7M8 7h9v9" />,
  rupee: (
    <>
      <path d="M7 4.5h10M7 8.5h10M14.5 4.5c0 4-2 7-6 7h-1.5l7 8" />
    </>
  ),
} as const;

export type IconName = keyof typeof paths;
export const ICON_NAMES = Object.keys(paths) as IconName[];

export function Icon({
  name,
  className = "h-5 w-5",
  strokeWidth = 1.6,
  ...rest
}: { name: IconName; strokeWidth?: number } & Omit<SVGProps<SVGSVGElement>, "name">) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      {paths[name] as ReactNode}
    </svg>
  );
}

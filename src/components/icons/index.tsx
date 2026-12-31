/**
 * Zoned icons, the Point's line. GENERATED FILE, DO NOT EDIT BY HAND.
 *
 * Regenerate with: bun run generate:icons
 * Generator:       scripts/generate-icons.ts
 * Drawings:        src/assets/icons/ (48 grid, see docs/doodles.md)
 *
 * Brand logos (GithubIcon, StravaIcon, KofiIcon) are re-exported from ./brand, that file is
 * hand-maintained.
 */

import type { ReactNode } from "react";
import type { IconProps } from "./types";

export type { IconProps } from "./types";
export { GithubIcon, StravaIcon, KofiIcon } from "./brand";

/**
 * Shared <svg> wrapper. `zn-picto` keeps the dot ink, vermillon only on the
 * selected item of a list (src/styles/components/picto.css).
 */
function Svg({
  size,
  className,
  children,
}: {
  size: number | string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className ? `zn-picto ${className}` : "zn-picto"}
    >
      {children}
    </svg>
  );
}

export function Activity({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M4 26H10L16.500 8L24.500 40L28 30.500" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(39.5 24)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M4 25H12L19 8L29 40L35 25H44" fill="none" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function AlertTriangle({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M12 41H6.500L24 7L41.500 41H36M24 20V25.500" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 38.8)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M24 7L42 40H6Z" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M24 20V30" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function ArrowLeft({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M41 24H7M21 10L7 24L21 38" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function ArrowLeftRight({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M7 15H41M33 7L41 15L33 23M41 33H7M15 25L7 33L15 41" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function ArrowRight({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M7 24H41M27 10L41 24L27 38" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function ArrowUp({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M24 41V7M10 21L24 7L38 21" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Bike({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><circle cx="10.5" cy="36" r="7" fill="none" stroke="currentColor" strokeWidth="5"/><circle cx="37.5" cy="36" r="7" fill="none" stroke="currentColor" strokeWidth="5"/><path d="M24 36L27 28.500L18 24.500L25 16L32 23.500H37" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(36 8.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><circle cx="36" cy="8.5" r="5.5" fill="currentColor"/><circle cx="10.5" cy="35" r="7" fill="none" stroke="currentColor" strokeWidth="6"/><circle cx="37.5" cy="35" r="7" fill="none" stroke="currentColor" strokeWidth="6"/><path d="M24 35L27 28L18 24L25 15L32 23H37" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Book({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M5.500 41.500L15.500 7L25.500 41.500M9.500 30H21.500" fill="none" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(39 38)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M8 41L24 7L40 41M14 30H34" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function BookOpen({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M5 20C12 18 19 20 24 24C29 20 36 18 43 20V40C36 38 29 39 24 43C19 39 12 38 5 40Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/><path transform="translate(24 10)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M5 12C12 10 19 12 24 16C29 12 36 10 43 12V36C36 34 29 35 24 39C19 35 12 34 5 36Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Brain({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M22 5C12 5 7 12 7 20C7 27 10 30 12 33V43H29V37H33Q37 37 37 33V28L41 26L37 18C36 10 31 5 22 5ZM10 20C10 27.92 13.84 31 22 31S34 27.92 34 20S30.16 9 22 9S10 12.08 10 20Z" fill="currentColor" fillRule="evenodd" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/><path transform="translate(22 20)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M22 5C12 5 7 12 7 20C7 27 10 30 12 33V43H29V37H33Q37 37 37 33V28L41 26L37 18C36 10 31 5 22 5Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Calculator({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M6 36A18 18 0 1 1 42 36" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M24 33L33 21" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 35)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M6 36A18 18 0 1 1 42 36M24 35L32 23" fill="none" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Calendar({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><rect x="6" y="9" width="36" height="33" rx="7" fill="none" stroke="currentColor" strokeWidth="6"/><path d="M16 4V11M32 4V11" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M15.500 21H16.500" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(28 29)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><rect x="6" y="9" width="36" height="33" rx="7" fill="none" stroke="currentColor" strokeWidth="6"/><path d="M16 4V11M32 4V11M8 21H40" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function CalendarOff({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><rect x="6" y="9" width="36" height="33" rx="7" fill="none" stroke="currentColor" strokeWidth="5.5"/><path d="M16 4V11M32 4V11" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M18 20L30 32M30 20L18 32" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function CalendarRange({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><circle cx="7" cy="17" r="4.500" fill="currentColor"/><circle cx="18.3" cy="17" r="4.500" fill="currentColor"/><circle cx="29.7" cy="17" r="4.500" fill="currentColor"/><circle cx="41" cy="17" r="4.500" fill="currentColor"/><circle cx="9" cy="33" r="4.500" fill="currentColor"/><circle cx="21" cy="33" r="4.500" fill="currentColor"/><path transform="translate(36 33)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><circle cx="8" cy="15" r="4.8" fill="currentColor"/><circle cx="19" cy="15" r="4.8" fill="currentColor"/><circle cx="30" cy="15" r="4.8" fill="currentColor"/><circle cx="41" cy="15" r="4.8" fill="currentColor"/><circle cx="13" cy="33" r="4.8" fill="currentColor"/><circle cx="24" cy="33" r="4.8" fill="currentColor"/><circle cx="35" cy="33" r="4.8" fill="currentColor"/></g>
      </>}
    </Svg>
  );
}

export function Check({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M8 25L19 36L40 12" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function ChevronDown({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M9 17L24 32L39 17" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function ChevronLeft({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M31 9L16 24L31 39" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function ChevronRight({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M17 9L32 24L17 39" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function ChevronUp({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M9 31L24 16L39 31" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function CircleIcon({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><circle cx="24" cy="24" r="13" fill="currentColor"/></>}
    </Svg>
  );
}

export function ClipboardCheck({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M11.500 13Q8 13.500 8 18V37Q8 42 13 42H35Q40 42 40 37V18Q40 13.500 36.500 13M16.500 28L22.500 34L32.500 22.500" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 10.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M14 10H8V42H40V10H34M16 26L22 32L32 20" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M19 5H29V12H19Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Clock({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M40.800 26A17 17 0 1 1 23 7M24 16V25L30.500 28.500" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(38.5 12)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" strokeWidth="6"/><path d="M24 14V25L31 29" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Code({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M15 12L4 24L15 36M33 12L44 24L33 36M27 10L21 38" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Coffee({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M6 11H33V27Q33 40 19.500 40Q6 40 6 27Z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path d="M34 17H36Q43 17 43 23.500T36 30H33" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(19.5 24.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M8 12H31V28Q31 39 19.500 39T8 28Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"/><path d="M34 18H36Q42 18 42 23.500T36 29H34" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Compass({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M35.800 14.300A17 17 0 1 1 12.200 14.300" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M32 21L27.500 31.500L16.500 35.500L21 25Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/><path transform="translate(24 9)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><circle cx="24" cy="24" r="17.5" fill="none" stroke="currentColor" strokeWidth="5.5"/><path d="M32 16L27.500 27.500L16 32L20.500 20.500Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Copy({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><rect x="17" y="17" width="24" height="24" rx="5" fill="none" stroke="currentColor" strokeWidth="5.5"/><path d="M31 7H12Q7 7 7 12V31" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Dices({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><rect x="7" y="7" width="34" height="34" rx="9" fill="none" stroke="currentColor" strokeWidth="5.5"/><circle cx="16.5" cy="16.5" r="3.6" fill="currentColor"/><circle cx="24" cy="24" r="3.6" fill="currentColor"/><circle cx="31.5" cy="31.5" r="3.6" fill="currentColor"/></>}
    </Svg>
  );
}

export function Download({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M24 6V30M12 19L24 31L36 19M7 41H41" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Droplets({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M24 5C32 15 38.500 22 38.500 29.500A14.500 14.500 0 0 1 9.500 29.500C9.500 22 16 15 24 5Z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 29.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M24 6C31 15 37.500 22 37.500 29.500A13.500 13.500 0 0 1 10.500 29.500C10.500 22 17 15 24 6Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Dumbbell({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M15 19H33C40 24 43 31 41 38Q39 43 34 43H14Q9 43 7 38C5 31 8 24 15 19ZM12 31C12 38.92 15.84 42 24 42S36 38.92 36 31S32.16 20 24 20S12 23.08 12 31Z" fill="currentColor" fillRule="evenodd" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/><path d="M15.500 18L13 10Q13 6.500 17 6.500H31Q35 6.500 35 10L32.500 18" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 31)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M15 20H33C40 25 43 31 41 38Q39 42 34 42H14Q9 42 7 38C5 31 8 25 15 20Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/><path d="M15.500 19L13 11Q13 6.500 17 6.500H31Q35 6.500 35 11L32.500 19" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function ExternalLink({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M19 10H13Q8 10 8 15V35Q8 40 13 40H33Q38 40 38 35V29M29 7H41V19M40 8L22 26" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Eye({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M4 24C12 10 36 10 44 24C36 38 12 38 4 24Z" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><circle cx="24" cy="24" r="5.5" fill="currentColor"/></>}
    </Svg>
  );
}

export function EyeOff({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M5 18C13 31 35 31 43 18M24 28.500V36M11.500 25.500L7 32M36.500 25.500L41 32" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function FileText({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M29 6H14Q10 6 10 10V38Q10 42 14 42H34Q38 42 38 38V15Z" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M19 24H29M19 32.500H29" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Filter({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M6 9H42L29 26V40L19 35V26Z" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Flag({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M9 6V43" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M13 8H40L33 17L40 26H13Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/><path transform="translate(26 38)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M9 6V43" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/><path d="M14 8H41L34 18L41 28H14Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Flame({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M26 5C28 14 39.500 18 39.500 29.500A15.500 14 0 0 1 8.500 29.500C8.500 22 13 19 14 12.500C18 14.500 20 16.500 20.500 19C24 15.500 26.500 11 26 5Z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 31)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M26 5C28 14 39.500 18 39.500 29.500A15.500 14 0 0 1 8.500 29.500C8.500 22 13 19 14 12.500C18 14.500 20 16.500 20.500 19C24 15.500 26.500 11 26 5Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function FlaskConical({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M17 5.500H31" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M20 8H28V14L43 36Q45 43 38 43H10Q3 43 5 36L20 14ZM12 32C12 39.92 15.84 43 24 43S36 39.92 36 32S32.16 21 24 21S12 24.08 12 32Z" fill="currentColor" fillRule="evenodd" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/><path transform="translate(24 32)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M17 6H31" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M20 8H28V15L41 37Q43 42 38 42H10Q5 42 7 37L20 15Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Footprints({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><ellipse cx="13.500" cy="15" rx="8" ry="10.500" fill="currentColor"/><path transform="translate(13.5 35)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/><ellipse cx="34.500" cy="20" rx="8" ry="10.500" fill="currentColor"/><ellipse cx="34.500" cy="39.500" rx="6.500" ry="5" fill="currentColor"/></g>
        <g className="zn-picto__sm"><ellipse cx="13" cy="15" rx="8" ry="11" fill="currentColor"/><ellipse cx="13" cy="34.500" rx="6.500" ry="5" fill="currentColor"/><ellipse cx="35" cy="20" rx="8" ry="11" fill="currentColor"/><ellipse cx="35" cy="39.500" rx="6.500" ry="5" fill="currentColor"/></g>
      </>}
    </Svg>
  );
}

export function Gauge({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M6 38A18 18 0 0 1 25.500 20.100M42 38A18 18 0 0 0 41 32" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M22 39L28.500 30.500" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(38 18.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M6 36A18 18 0 1 1 42 36M24 35L32 23" fill="none" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Generate({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M7 41L21.500 26.500" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(32 17)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/><path d="M31 4V4.500M43 6L42 7M44.500 18H44.500M42 29L41 28" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></g>
        <g className="zn-picto__sm"><path d="M8 40L29 19" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/><path d="M27 8L26 7M39 21L41 22M38 10L41 7" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Gift({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><rect x="8" y="24.5" width="32" height="17.5" rx="4" fill="none" stroke="currentColor" strokeWidth="5.5"/><path d="M5 24.500H43M24 26V40" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M12 15L6.500 8M36 15L41.500 8" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 11.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><rect x="8" y="20" width="32" height="22" rx="4" fill="none" stroke="currentColor" strokeWidth="6"/><path d="M24 20V42M14 8L24 18L34 8" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Heart({ className, size = 24, filled = false }: IconProps) {
  return (
    <Svg size={size} className={className}>
      {filled ? (
        <><path d="M24 41.500C8 30 4 22 6.500 14.500C9 6.500 19 5.500 24 14C29 5.500 39 6.500 41.500 14.500C44 22 40 30 24 41.500Z" fill="currentColor" stroke="currentColor" strokeWidth="5.5" strokeLinejoin="round"/></>
      ) : <>
        <g className="zn-picto__lg"><path d="M24 41.500C8 30 4 22 6.500 14.500C9 6.500 19 5.500 24 14C29 5.500 39 6.500 41.500 14.500C44 22 40 30 24 41.500Z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 26)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M24 41.500C8 30 4 22 6.500 14.500C9 6.500 19 5.500 24 14C29 5.500 39 6.500 41.500 14.500C44 22 40 30 24 41.500Z" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function HeartPulse({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M7.500 20C4 9 18 2 24 13C28.500 4.500 38.500 6 40.500 14M15 35L23.500 41.500L31 36" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M4 28H12L17 19.500L23 32L26 26.500" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(38.5 26)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M7.500 19C4 8 18 2 24 12C30 2 44 8 40.500 19M14 35L24 42L34 35" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M4 28H15L20 21L26 32L29 28H43" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Home({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M7 22L24 7L41 22V36Q41 41 36 41H12Q7 41 7 36ZM24 40V29" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Image({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><rect x="6" y="8" width="36" height="32" rx="6" fill="none" stroke="currentColor" strokeWidth="5.5"/><path d="M8 34L18 24L27 33L32 28L40 35" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><circle cx="31.5" cy="18" r="3.6" fill="currentColor"/></>}
    </Svg>
  );
}

export function Info({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><circle cx="24" cy="24" r="19.5" fill="none" stroke="currentColor" strokeWidth="5"/><path transform="translate(24 17)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/><path d="M24 29.500V34" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>
        <g className="zn-picto__sm"><path d="M24 22V40M17 22H24M16 40H32" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/><circle cx="23" cy="9" r="4.8" fill="currentColor"/></g>
      </>}
    </Svg>
  );
}

export function Languages({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><circle cx="24" cy="24" r="17.5" fill="none" stroke="currentColor" strokeWidth="5"/><ellipse cx="24" cy="24" rx="7.500" ry="17.500" fill="none" stroke="currentColor" strokeWidth="4.500"/><path d="M7 24H41" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function LayoutGrid({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M9 9H18V18H9ZM30 9H39V18H30ZM9 30H18V39H9ZM30 30H39V39H30Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Leaf({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M14 35C5 18 18 7 42 7C43 31 30 43 14 35Z" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M7 42L12 36.500" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(27 21.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M14 35C5 18 18 7 42 7C43 31 30 43 14 35Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/><path d="M6 43L14 34" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Level1({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M8 42V38M18.5 42V42M29 42V42M39.5 42V42" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(8.5 25.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M7.5 41V32M18.5 41V41M29.5 41V41M40.5 41V41" fill="none" stroke="currentColor" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Level2({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M8 42V38M18.5 42V32M29 42V42M39.5 42V42" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(18.5 19.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M7.5 41V32M18.5 41V24M29.5 41V41M40.5 41V41" fill="none" stroke="currentColor" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Level3({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M8 42V38M18.5 42V32M29 42V26M39.5 42V42" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(29 13.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M7.5 41V32M18.5 41V24M29.5 41V16M40.5 41V41" fill="none" stroke="currentColor" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Level4({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M8 42V38M18.5 42V32M29 42V26M39.5 42V20" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(39 7.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M7.5 41V32M18.5 41V24M29.5 41V16M40.5 41V8" fill="none" stroke="currentColor" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Library({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M25 11H42M7 25H42M7 39H32" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(11 11)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M22 11H42M7 25H42M7 39H32" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/><circle cx="10" cy="11" r="4.5" fill="currentColor"/></g>
      </>}
    </Svg>
  );
}

export function Lightbulb({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M16 33C8 26 9 7 24 7S40 26 32 33Z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path d="M18 42H30" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 20)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M17 31C9 25 10 7 24 7S39 25 31 31Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/><path d="M18 42H30" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Link2({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M20 14H15A10 10 0 0 0 15 34H20M28 14H33A10 10 0 0 1 33 34H28M17 24H31" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function List({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M19 11H42M19 24H42M19 37H42" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><circle cx="8" cy="11" r="3.8" fill="currentColor"/><circle cx="8" cy="24" r="3.8" fill="currentColor"/><circle cx="8" cy="37" r="3.8" fill="currentColor"/></>}
    </Svg>
  );
}

export function Loader2({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M24 7A17 17 0 1 1 7 24" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Lock({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M15 21V15A9 9 0 0 1 33 15V21" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M11 22H37V40H11Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function LockOpen({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M15 21V15A9 9 0 0 1 32 11" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><rect x="9.5" y="22" width="29" height="19" rx="4" fill="none" stroke="currentColor" strokeWidth="5.5"/></>}
    </Svg>
  );
}

export function Menu({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M6 12H42M6 24H42M6 36H42" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Minus({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M8 24H40" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Moon({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M27 6A18.500 18.500 0 1 0 42 31A16 16 0 0 1 27 6Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/><path transform="translate(37.5 14.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M27 6A18.500 18.500 0 1 0 42 31A16 16 0 0 1 27 6Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function MoreHorizontal({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><circle cx="8.5" cy="24" r="4.8" fill="currentColor"/><circle cx="24" cy="24" r="4.8" fill="currentColor"/><circle cx="39.5" cy="24" r="4.8" fill="currentColor"/></>}
    </Svg>
  );
}

export function MoreVertical({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><circle cx="24" cy="8.5" r="4.8" fill="currentColor"/><circle cx="24" cy="24" r="4.8" fill="currentColor"/><circle cx="24" cy="39.5" r="4.8" fill="currentColor"/></>}
    </Svg>
  );
}

export function Mountain({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M15.500 5L24.500 19H20.500L27.500 33H3.500L10.500 19H6.500Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/><path d="M15.500 34V43" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(39 37.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M24 4L34 19H30L39 34H9L18 19H14Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/><path d="M24 35V43" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function New({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path transform="translate(24 33)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/><path d="M24 7V18M7 14L14 22M41 14L34 22" fill="none" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round"/></g>
        <g className="zn-picto__sm"><path d="M24 8V22M8 14L16 24M40 14L32 24M12 39H36" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Pencil({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M8 40L10.500 29.500L31 9Q35 5 39 9T39 17L18.500 37.500Z" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M27 14L34 21" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Pill({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><g transform="rotate(-45 24 24)"><rect x="2.5" y="12" width="43" height="24" rx="12" fill="none" stroke="currentColor" strokeWidth="5"/><path d="M21 13.500H14A10.500 10.500 0 0 0 14 34.500H21Z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round"/></g><path transform="translate(30.6 17.4)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><g transform="rotate(-45 24 24)"><rect x="4" y="13" width="40" height="22" rx="11" fill="none" stroke="currentColor" strokeWidth="5.5"/><path d="M24 14H15A10 10 0 0 0 15 34H24Z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round"/></g></g>
      </>}
    </Svg>
  );
}

export function Plus({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M24 8V40M8 24H40" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Pool({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M4 28C9 22 13 22 18 28S28 34 33 28S39 22 44 28M4 40C9 34 13 34 18 40S28 46 33 40S39 34 44 40" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(32 12)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><circle cx="32" cy="12" r="6" fill="currentColor"/><path d="M4 27C9 21 13 21 18 27S28 33 33 27S39 21 44 27M4 40C9 34 13 34 18 40S28 46 33 40S39 34 44 40" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Protein({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M17 7C25 3 31 8 36 11C44 16 45 27 39 33C34 38 30 43 22 41.500C12 40 4 36 5 26C6 18 9 11 17 7Z" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24.5 23.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M17 7C25 3 31 8 36 11C44 16 45 27 39 33C34 38 30 43 22 41.500C12 40 4 36 5 26C6 18 9 11 17 7Z" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><circle cx="24" cy="24" r="6.5" fill="currentColor"/></g>
      </>}
    </Svg>
  );
}

export function Redo2({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M32 7L42 17L32 27M40 17H19A11.500 11.500 0 0 0 19 40H31" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function RefreshCw({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M41 6V16H31M39.500 15A17 17 0 0 0 7.500 21M7 42V32H17M8.500 33A17 17 0 0 0 40.500 27" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Rocket({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M24 3.500C35 11 38 22 38 34H10C10 22 13 11 24 3.500Z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path d="M18 42.500V43.500M30 42.500V43.500M24 41.500V44" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 23)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M24 5C32 12 34 21 34 31H14C14 21 16 12 24 5Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"/><path d="M24 39V43M14 39V41M34 39V41" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function RotateCcw({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M8 7V18H19M9.500 17A17 17 0 1 1 7.500 29" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Route({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M8 42H30A8 8 0 0 0 30 26H18A8 8 0 0 1 18 10H25" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(38 10)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M8 41H31A8 8 0 0 0 31 25H17A8 8 0 0 1 17 9H40" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Run({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M27 21L21 31L31 34L28 43M20 32L15 39H6M13 24L19 18L27 20L33 26H39" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(34 10)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><circle cx="34" cy="9.5" r="5.5" fill="currentColor"/><path d="M27 20L21 31L31 34L28 44M20 32L15 39H6M13 24L19 17.500L27 20L33 26H40" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Save({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M12 8H32L40 16V36Q40 40 36 40H12Q8 40 8 36V12Q8 8 12 8Z" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M18 28H30V39H18Z" fill="currentColor" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/><path d="M18 15H26" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Search({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><circle cx="20.5" cy="20.5" r="13.5" fill="none" stroke="currentColor" strokeWidth="6"/><path d="M31 31L41 41" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Send({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M42 6L5 20L20 27L28 43ZM20 27L31 17" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Settings({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><circle cx="24" cy="24" r="10.5" fill="none" stroke="currentColor" strokeWidth="6.5"/><path d="M37.9 29.7L41.1 31.1M29.7 37.9L31.1 41.1M18.3 37.9L16.9 41.1M10.1 29.7L6.9 31.1M10.1 18.3L6.9 16.9M18.3 10.1L16.9 6.9M29.7 10.1L31.1 6.9M37.9 18.3L41.1 16.9" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Share({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M11 24L36 11M11 24L36 37" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><circle cx="11" cy="24" r="6.5" fill="currentColor"/><circle cx="36" cy="10.5" r="6.5" fill="currentColor"/><circle cx="36" cy="37.5" r="6.5" fill="currentColor"/></>}
    </Svg>
  );
}

export function Shield({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M24 5L40 11V23C40 33 33 39.500 24 43.500C15 39.500 8 33 8 23V11Z" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 22.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M24 6L39 12V23C39 32 33 38 24 42C15 38 9 32 9 23V12Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Shuffle({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M6 14H12C23 14 25 34 35 34H41M6 34H12C16 34 18.500 31.500 20.500 28.500M27 19.500C29 16.500 31.500 14 35 14H41M35 7L42 14L35 21M35 27L42 34L35 41" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function SlidersHorizontal({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M6 15H20M39 15H42M6 33H9M28 33H42" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><circle cx="29.5" cy="15" r="6" fill="none" stroke="currentColor" strokeWidth="5.5"/><circle cx="18.5" cy="33" r="6" fill="none" stroke="currentColor" strokeWidth="5.5"/></>}
    </Svg>
  );
}

export function Snowflake({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M30.4 44.5L24 38L17.6 44.5M9.4 39.8L11.9 31L3 28.8M3 19.2L11.9 17L9.4 8.2M17.6 3.5L24 10L30.4 3.5M38.6 8.2L36.1 17L45 19.2M45 28.8L36.1 31L38.6 39.8" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 24)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M24 24L24 43M24 24L7.5 33.5M24 24L7.5 14.5M24 24L24 5M24 24L40.5 14.5M24 24L40.5 33.5" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path d="M30.2 42L24 36L17.8 42M11.5 38.3L13.6 30L5.4 27.7M5.4 20.3L13.6 18L11.5 9.7M17.8 6L24 12L30.2 6M36.5 9.7L34.4 18L42.6 20.3M42.6 27.7L34.4 30L36.5 38.3" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Star({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M24.0 4.0L32.5 13.8L44.4 18.9L37.8 30.0L36.6 42.9L24.0 40.0L11.4 42.9L10.2 30.0L3.6 18.9L15.5 13.8ZM12.2 25C12.2 32.775999999999996 15.975999999999999 35.8 24 35.8S35.8 32.775999999999996 35.8 25S32.024 14.2 24 14.2S12.2 17.224 12.2 25Z" fill="currentColor" fillRule="evenodd" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/><path transform="translate(24 25)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M24.0 5.5L29.9 17.4L43.0 19.3L33.5 28.6L35.8 41.7L24.0 35.5L12.2 41.7L14.5 28.6L5.0 19.3L18.1 17.4Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Sun({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M38 24L43.5 24M33.9 33.9L37.8 37.8M24 38L24 43.5M14.1 33.9L10.2 37.8M10 24L4.5 24M14.1 14.1L10.2 10.2M24 10L24 4.5M33.9 14.1L37.8 10.2" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 24)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><circle cx="24" cy="24" r="9" fill="currentColor"/><path d="M41 24L44 24M36 36L38.1 38.1M24 41L24 44M12 36L9.9 38.1M7 24L4 24M12 12L9.9 9.9M24 7L24 4M36 12L38.1 9.9" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Target({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M24.500 11.300A15.500 15.500 0 1 0 36.700 23.500" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M31 17L36.500 11.500V5M36.500 11.500H43" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(21.5 26.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" strokeWidth="6"/><circle cx="24" cy="24" r="6.5" fill="currentColor"/></g>
      </>}
    </Svg>
  );
}

export function ThemeAuto({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><circle cx="24" cy="24" r="16.5" fill="none" stroke="currentColor" strokeWidth="5.5"/><path d="M24 9A15 15 0 0 1 24 39Z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Timer({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><circle cx="24" cy="28" r="15" fill="none" stroke="currentColor" strokeWidth="6"/><path d="M19 5H29" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M39 10L42 13" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 28)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><circle cx="24" cy="28" r="14.5" fill="none" stroke="currentColor" strokeWidth="6"/><path d="M19 5H29M24 21V28" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Track({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M27.500 11H17A13 13 0 0 0 17 37H31A13 13 0 0 0 43.300 28.300" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M18 24H27" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(40 14)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M17 11H31A13 13 0 0 1 31 37H17A13 13 0 0 1 17 11ZM18 24H30" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Trash2({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M6 13H42M17 12V7H31V12M11 14L13 41H35L37 14M24 23V32" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function TrendingUp({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M5 39L17 26L25 33L33 22.500" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(39 11.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M5 37L17 24L26 32L42 12M30 11H42V23" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Undo2({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M16 7L6 17L16 27M8 17H29A11.500 11.500 0 0 1 29 40H17" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Upload({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M24 32V8M12 19L24 7L36 19M7 41H41" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function UserRound({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><circle cx="24" cy="14.5" r="9" fill="currentColor"/><path d="M8 41C9 32 15 29.500 24 29.500S39 32 40 41" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Utensils({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M6 24H42C42 35 34 42 24 42S6 35 6 24Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/><path transform="translate(24 11)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M6 25H42C42 35 34 42 24 42S6 35 6 25Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/><circle cx="24" cy="12.5" r="6.5" fill="currentColor"/></g>
      </>}
    </Svg>
  );
}

export function Watch({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><rect x="8.500" y="11.500" width="31" height="25" rx="7" fill="none" stroke="currentColor" strokeWidth="5"/><path d="M18 8L19 4H29L30 8ZM18 40L19 44H29L30 40Z" fill="currentColor" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/><path transform="translate(24 24)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><rect x="9" y="12" width="30" height="24" rx="7" fill="none" stroke="currentColor" strokeWidth="6.5"/><path d="M18 8L19 4H29L30 8ZM18 40L19 44H29L30 40Z" fill="currentColor" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Wheat({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><ellipse cx="15.200" cy="24" rx="4.800" ry="8" transform="rotate(-38 15.200 24)" fill="currentColor"/><ellipse cx="32.800" cy="24" rx="4.800" ry="8" transform="rotate(38 32.800 24)" fill="currentColor"/><ellipse cx="15.200" cy="37" rx="4.800" ry="8" transform="rotate(-38 15.200 37)" fill="currentColor"/><ellipse cx="32.800" cy="37" rx="4.800" ry="8" transform="rotate(38 32.800 37)" fill="currentColor"/><path d="M24 44.500V24" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 10.5)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><ellipse cx="15.200" cy="19" rx="4.800" ry="8" transform="rotate(-38 15.200 19)" fill="currentColor"/><ellipse cx="32.800" cy="19" rx="4.800" ry="8" transform="rotate(38 32.800 19)" fill="currentColor"/><ellipse cx="15.200" cy="33" rx="4.800" ry="8" transform="rotate(-38 15.200 33)" fill="currentColor"/><ellipse cx="32.800" cy="33" rx="4.800" ry="8" transform="rotate(38 32.800 33)" fill="currentColor"/><path d="M24 44V20" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path d="M24 5C28 9 28 13 24 17C20 13 20 9 24 5Z" fill="currentColor" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function Women({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><circle cx="24" cy="18" r="13.5" fill="none" stroke="currentColor" strokeWidth="5.5"/><path d="M24 32V44M17 38.500H31" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/><path transform="translate(24 18)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><circle cx="24" cy="17" r="11.5" fill="none" stroke="currentColor" strokeWidth="6.5"/><path d="M24 30V44M16 37.500H32" fill="none" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

export function X({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<><path d="M11 11L37 37M37 11L11 37" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></>}
    </Svg>
  );
}

export function Zap({ className, size = 24 }: Omit<IconProps, "filled">) {
  return (
    <Svg size={size} className={className}>
      {<>
        <g className="zn-picto__lg"><path d="M26 4L7 27H19L16 44L36 20H24Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/><path transform="translate(38 37)" d="M0-6.500C5-6.500 7.500-4.500 7.500 0S5 6.500 0 6.500S-7.500 4.500-7.500 0S-5-6.500 0-6.500Z" fill="var(--accent,#E8452A)"/></g>
        <g className="zn-picto__sm"><path d="M28 4L8 27H21L18 44L39 20H26Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/></g>
      </>}
    </Svg>
  );
}

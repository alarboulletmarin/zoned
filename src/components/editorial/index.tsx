/**
 * Editorial atoms, the shared heading, rhythm and reveal helpers used across
 * the app (56 files import from here).
 *
 * These used to be the landing page's motion kit: the title faded up as you
 * scrolled to it, grids cascaded their children in, single blocks rose into
 * place and counters ticked from zero. The redesign's rule is that motion
 * reports where something came from or that a wait is real, nothing moves to
 * decorate, and a heading sliding in as you reach it is decoration.
 *
 * So the components stay, with their signatures untouched, and render plain
 * DOM. Keeping the API is what lets 56 call sites go unedited; removing the
 * animation is what removed `framer-motion` from the app entirely.
 *
 * The type also changed families: `EditorialTitle` was Space Grotesk semibold
 * ITALIC, which was the app's old display face. The redesign's display is
 * Bricolage Grotesque, upright, and it is set through the `.zn-display` /
 * `.zn-title` roles in `src/styles/components/_type.css`.
 */

import { cn } from "@/lib/utils";

// ────────────────────────────────────────────────────────────────────────────
// EditorialTitle
// ────────────────────────────────────────────────────────────────────────────

/**
 * The heading at the top of a section.
 *
 * `size` picks a step of the display scale rather than a pixel size, so the
 * mobile reduction comes from the token layer instead of a breakpoint here:
 *   xl, the screen title, 46px (30px on a phone)
 *   lg, a section title, 38px
 *   md, a sub-section, 26px
 */
export function EditorialTitle({
  children,
  size = "lg",
  className = "",
  as = "h2",
}: {
  children: React.ReactNode;
  size?: "lg" | "xl" | "md";
  className?: string;
  as?: "h1" | "h2" | "h3";
}) {
  const cls =
    size === "xl"
      ? cn("zn-display", className)
      : cn("zn-title", className);
  const level = size === "xl" ? "3" : size === "md" ? "3" : "1";
  const Tag = as;

  return (
    <Tag className={cls} data-level={level}>
      {children}
    </Tag>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Stagger reveal (grid)
// ────────────────────────────────────────────────────────────────────────────

// ────────────────────────────────────────────────────────────────────────────
// FadeUp
// ────────────────────────────────────────────────────────────────────────────

// ────────────────────────────────────────────────────────────────────────────
// useCountUp
// ────────────────────────────────────────────────────────────────────────────

// ────────────────────────────────────────────────────────────────────────────
// Shared class strings
// ────────────────────────────────────────────────────────────────────────────

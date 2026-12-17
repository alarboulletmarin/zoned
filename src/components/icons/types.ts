/**
 * Shared icon contract.
 *
 * Kept in its own module so that both the generated `index.tsx` and the
 * hand-written `brand.tsx` can depend on it without a circular import.
 */

export interface IconProps {
  className?: string;
  size?: number | string;
  /**
   * Switch to the solid variant of the glyph.
   *
   * Only drawings with a `.filled.svg` variant accept it (the favourite heart);
   * the others type it out, so tsc flags a call site asking for one. The brand
   * logos in `brand.tsx` have a single form and ignore it.
   */
  filled?: boolean;
}

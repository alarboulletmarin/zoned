import type { ReactNode } from "react";

/** Puts the translate mark beside a block (a heading, a paragraph, a list) without
 *  changing the markup when there is no mark: French and English stay as they were.
 *  `fill` lets the block keep the whole width, for a row such as a step;
 *  `below` puts the mark under the block, for a display title whose box is
 *  wider than its wrapped lines. */
export function FallbackRow({ mark, fill, below, children }: { mark: ReactNode; fill?: boolean; below?: boolean; children: ReactNode }) {
  if (!mark) return children;
  return (
    <div className="zn-fallback-row" data-fill={fill || undefined} data-below={below || undefined}>
      {children}
      <span className="zn-fallback-row__mark">{mark}</span>
    </div>
  );
}

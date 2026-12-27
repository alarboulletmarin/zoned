import type { ReactNode } from "react";

/**
 * The line above a page's title: the way back, or a kicker, or nothing. Every
 * page has one, empty or not, so every title starts at the same height.
 */
export function PageLine({ children }: { children?: ReactNode }) {
  return <div className="zn-pageline">{children}</div>;
}

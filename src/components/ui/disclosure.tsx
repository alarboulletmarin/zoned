import type { ComponentProps, ReactNode } from "react";

import { ChevronDown } from "@/components/icons";
import { cn } from "@/lib/utils";

interface DisclosureProps extends ComponentProps<"details"> {
  /** What the row says. No link or button in it: the whole row is one control. */
  label: ReactNode;
  /** The row paints itself, `.zn-disclosure__chevron` included: a card strip. */
  bare?: boolean;
}

/**
 * The one way to fold content: a full-width row with a chevron, and a panel.
 *
 * A native `<details>`: the browser announces the state and handles the keys,
 * the panel stays in the prerendered HTML and opens before any script runs.
 * The paint is `.zn-disclosure` in `components/_layout.css`.
 */
export function Disclosure({ label, bare = false, className, children, ...props }: DisclosureProps) {
  return (
    <details className={cn("zn-disclosure", className)} data-bare={bare || undefined} {...props}>
      <summary className="zn-disclosure__summary">
        {label}
        {!bare && <ChevronDown className="zn-disclosure__chevron" />}
      </summary>
      <div className="zn-disclosure__panel">{children}</div>
    </details>
  );
}

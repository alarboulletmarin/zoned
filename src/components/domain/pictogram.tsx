import type { ComponentType, FunctionComponent, SVGProps } from "react";
import type { IconProps } from "@/components/icons";
import { cn } from "@/lib/utils";

/** Adapt the Point SVGs to the shared icon contract; filled has no variant. */
export function pictogram(Art: ComponentType<SVGProps<SVGSVGElement>>): FunctionComponent<IconProps> {
  return function PointIcon({ size = 24, className }: IconProps) {
    return (
      <Art width={size} height={size} className={cn("zn-picto", className)} aria-hidden="true" focusable="false" />
    );
  };
}

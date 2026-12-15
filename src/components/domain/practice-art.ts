import type { FunctionComponent, SVGProps } from "react";
import Trail from "@/assets/doodles/trail.svg?react";
import Duo from "@/assets/doodles/duo.svg?react";
import type { Practice } from "@/types/practice";

/**
 * La figure de chaque pratique. Une seule table, pour que les trois surfaces
 * qui en montrent une ne divergent pas.
 *
 *   route     `duo`, le Z du logo et le Point qui courent ensemble.
 *   trail     `trail`, le Point en terrain, dessiné pour cette pratique.
 *
 * Le type est celui qu'`EmptyState.art` attend : un SVG importé avec `?react`.
 */
export const PRACTICE_ART: Record<
  Practice,
  FunctionComponent<SVGProps<SVGElement>>
> = {
  road: Duo,
  trail: Trail,
};

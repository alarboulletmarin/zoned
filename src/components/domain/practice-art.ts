import type { FunctionComponent, SVGProps } from "react";
import trailRaw from "@/assets/doodles/trail.svg?raw";
import duoRaw from "@/assets/doodles/duo.svg?raw";
import type { Practice } from "@/types/practice";
import { pointScene } from "@/components/domain/PointScene";

const Trail = pointScene("trail", trailRaw);
const Duo = pointScene("duo", duoRaw);

/**
 * La figure de chaque pratique. Une seule table, pour que les trois surfaces
 * qui en montrent une ne divergent pas.
 *
 *   route     `duo`, le Z du logo et le Point qui courent ensemble.
 *   trail     `trail`, le Point en terrain, dessiné pour cette pratique.
 *
 * Le type est celui qu'`EmptyState.art` attend : une scène du Point, qui
 * s'anime au clic (`pointScene`).
 */
export const PRACTICE_ART: Record<
  Practice,
  FunctionComponent<SVGProps<SVGElement>>
> = {
  road: Duo,
  trail: Trail,
};

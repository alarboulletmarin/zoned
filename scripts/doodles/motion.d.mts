/** One scene's motion: draw(t) renders the inside of its <svg> at t seconds. */
export interface Motion {
  duration: number;
  viewBox: string;
  draw(t: number): string;
}
export declare const motion: Record<string, Motion>;

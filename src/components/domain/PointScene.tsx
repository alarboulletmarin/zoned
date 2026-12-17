import type { FunctionComponent, SVGProps } from "react";

/** The svgs playing now; a click while one plays asks for one more round. */
const playing = new WeakMap<SVGSVGElement, { again: boolean }>();

/**
 * A scene of the Point, from its raw SVG (`?raw`), that plays its motion when
 * clicked (#327). The still pose is the server's markup and stays so at
 * hydration; the motion (scripts/doodles/motion.mjs) is fetched on the first
 * click, so no page pays for it up front. Each motion starts from the pose and
 * ends on it, so the still drawing takes its place back without a jump.
 *
 * Same props as an `?react` import, so a call site swaps the import only.
 */
export function pointScene(name: string, raw: string): FunctionComponent<SVGProps<SVGElement>> {
  const viewBox = raw.match(/viewBox="([^"]+)"/)?.[1];
  const still = raw.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return function PointScene({ onClick, ...props }: SVGProps<SVGElement>) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={viewBox}
        fill="none"
        data-scene={name}
        {...(props as SVGProps<SVGSVGElement>)}
        onClick={(event) => {
          onClick?.(event);
          play(event.currentTarget, name, still);
        }}
        dangerouslySetInnerHTML={{ __html: still }}
      />
    );
  };
}

function play(svg: SVGSVGElement, name: string, still: string) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const busy = playing.get(svg);
  if (busy) {
    busy.again = true; // a second click replays, without cutting the first
    return;
  }
  const run = { again: false };
  playing.set(svg, run);
  import("../../../scripts/doodles/motion.mjs")
    .then(({ motion }) => {
      const scene = motion[name];
      let start: number | null = null;
      const tick = (now: number) => {
        start ??= now;
        const t = (now - start) / 1000;
        if (!svg.isConnected) {
          playing.delete(svg);
        } else if (t < scene.duration) {
          svg.innerHTML = scene.draw(t);
          requestAnimationFrame(tick);
        } else if (run.again) {
          run.again = false;
          start = now;
          requestAnimationFrame(tick);
        } else {
          svg.innerHTML = still;
          playing.delete(svg);
        }
      };
      requestAnimationFrame(tick);
    })
    .catch(() => {
      // The motion is decoration: offline or after a deploy its chunk may not
      // load, and the still pose, which never left, is the whole answer.
      playing.delete(svg);
    });
}

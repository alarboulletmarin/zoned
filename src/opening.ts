/* The opening (index.html #loading-shell, docs/doodles.md "L'ouverture").

   ONE object moves from start to end: the Point runs alone in the middle of
   the screen, flexes and jumps from a planted foot, loses its ink on the way
   up while the app shows underneath with a dotless "zoned", and lands against
   the "d" of the header's wordmark as its dot, with a small swell.

   The run is CSS (the eight frames start before the bundle exists). The jump
   is here, because where it lands is only known once the app has laid out its
   header: the target is the ink of the real wordmark dot, measured, so the
   landing holds at any width and on any route that shows the top bar.

   Timings come from the design canvas ("Ouverture, en mouvement"):
   at least one stride, then a crouch, the flight and the swell. 640 + 120 +
   780 + 200 = 1740ms when the app is ready in time. A slow load keeps the
   Point running and jumps on the next planted foot once the app is there.

   src/assets/doodles/frames.test.ts asserts the sum and the whole stride. */

export const OPENING = {
  /** The shortest run before a jump: one stride of the cycle (--rc-dur). */
  run: 640,
  /** Planted foot to take-off. */
  crouch: 120,
  /** Take-off to landing. */
  fly: 780,
  /** The dot swells, then settles: after that the wordmark is whole. */
  pop: 200,
} as const;

/** The cycle's two foot strikes, frames 1 and 5 of 8 (80ms each). */
const STRIKE_EVERY = 320;

/** Give up waiting for a header after this, and leave with a plain fade. */
const READY_TIMEOUT = 10_000;

/* The flight, sampled every 30ms on the canvas and normalised: offset, then
   the share of the way travelled in x, y, rotation, and of the shrink in x, y.
   A negative shrink is a stretch: the body lengthens as it leaves the ground. */
const FLIGHT: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [0.0385, 0.025, 0.1524, 0.0071, 0.0407, -0.0273],
  [0.0769, 0.0586, 0.286, 0.0357, 0.0972, -0.0294],
  [0.1154, 0.0991, 0.4025, 0.0871, 0.1676, -0.0018],
  [0.1538, 0.1458, 0.5035, 0.1557, 0.2468, 0.0537],
  [0.1923, 0.1967, 0.5905, 0.2371, 0.3301, 0.1323],
  [0.2308, 0.2514, 0.6651, 0.3257, 0.4134, 0.2274],
  [0.2692, 0.3085, 0.7285, 0.4186, 0.4939, 0.3318],
  [0.3077, 0.367, 0.7819, 0.5086, 0.5696, 0.4385],
  [0.3461, 0.4261, 0.8267, 0.5929, 0.6393, 0.5418],
  [0.3846, 0.4849, 0.8639, 0.6714, 0.7024, 0.6371],
  [0.4231, 0.5428, 0.8944, 0.74, 0.7587, 0.721],
  [0.4615, 0.5991, 0.9191, 0.8, 0.8081, 0.7923],
  [0.5, 0.653, 0.939, 0.85, 0.8506, 0.8505],
  [0.5385, 0.7042, 0.9548, 0.8914, 0.8916, 0.8915],
  [0.5769, 0.7521, 0.9671, 0.9243, 0.924, 0.924],
  [0.6154, 0.7963, 0.9765, 0.9486, 0.9488, 0.9488],
  [0.6539, 0.8366, 0.9836, 0.9671, 0.9671, 0.9671],
  [0.6923, 0.8727, 0.9889, 0.98, 0.9801, 0.9801],
  [0.7308, 0.9043, 0.9927, 0.9886, 0.9888, 0.9888],
  [0.7692, 0.9313, 0.9954, 0.9943, 0.9943, 0.9942],
  [0.8077, 0.9538, 0.9972, 0.9971, 0.9974, 0.9974],
  [0.8462, 0.9716, 0.9984, 0.9986, 0.9991, 0.999],
  [0.8846, 0.9849, 0.9992, 1.0, 0.9997, 0.9997],
  [0.9231, 0.9938, 0.9997, 1.0, 1.0, 0.9999],
  [0.9615, 0.9988, 0.9999, 1.0, 1.0, 1.0],
  [1.0, 1.0, 1.0, 1.0, 1.0, 1.0],
];

/** The Point's body centre in the 280 x 270 figure, its transform origin. */
const ORIGIN = { x: 126.03, y: 123.1 };
/** The body leans 7 degrees in the drawing; the dot of the wordmark does not. */
const LEAN = -7;

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/** The ink box of the header's wordmark dot, or null when no header shows it. */
function dotInk(): DOMRect | null {
  const dot = document.querySelector<HTMLElement>(".zn-topbar .zn-wordmark__dot");
  const box = dot?.getBoundingClientRect();
  if (!dot || !box || box.width === 0 || box.bottom <= 0) return null;
  const style = getComputedStyle(dot);
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return null;
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const m = ctx.measureText(".");
  // An inline box spans the font's ascent and descent: its top is that far
  // above the baseline, and the glyph's ink is measured from the same baseline.
  const baseline = box.top + m.fontBoundingBoxAscent;
  const left = box.left - m.actualBoundingBoxLeft;
  const top = baseline - m.actualBoundingBoxAscent;
  return new DOMRect(left, top, box.left + m.actualBoundingBoxRight - left, baseline + m.actualBoundingBoxDescent - top);
}

/** Resolves with the dot's ink once the app has drawn its header, or null. */
async function whenReady(): Promise<DOMRect | null> {
  const giveUp = performance.now() + READY_TIMEOUT;
  await document.fonts?.ready;
  for (;;) {
    const ink = dotInk();
    if (ink) return ink;
    if (performance.now() > giveUp) return null;
    await new Promise((r) => requestAnimationFrame(r));
  }
}

/** Elapsed time on the run cycle's own clock (it starts at first paint, not at navigation). */
function cycleTime(): number {
  const played = document.querySelector(".rc-f--1")?.getAnimations?.()[0]?.currentTime;
  return typeof played === "number" ? played : performance.now();
}

function leave(shell: HTMLElement) {
  shell.classList.add("hidden");
}

async function jump(shell: HTMLElement, target: DOMRect) {
  const fig = shell.querySelector<HTMLElement>(".shell-fig");
  const body = shell.querySelector<SVGGraphicsElement>(".shell-body path");
  const ink = shell.querySelector<HTMLElement>(".shell-ink");
  const paper = shell.querySelector<HTMLElement>(".shell-paper");
  const shadow = shell.querySelector<HTMLElement>(".shell-shadow");
  const air = shell.querySelector<HTMLElement>(".shell-air");
  const run = shell.querySelector<HTMLElement>(".shell-run");
  if (!fig || !body || !ink || !paper || !shadow || !air || !run) return leave(shell);

  // Hold the foot strike that is showing: the crouch starts from it.
  const t = cycleTime() % 640;
  const strike = t < STRIKE_EVERY ? 1 : 5;
  run.querySelectorAll<SVGGElement>(".rc-f").forEach((f) => {
    f.style.animation = "none";
    f.style.opacity = f.classList.contains(`rc-f--${strike}`) ? "1" : "0";
  });
  // The app answers from the jump on.
  shell.style.pointerEvents = "none";
  shell.querySelector(".shell-stack")?.setAttribute("aria-hidden", "true");

  const box = fig.getBoundingClientRect();
  const k = box.width / 280;
  const from = { x: box.left + ORIGIN.x * k, y: box.top + ORIGIN.y * k };
  const dx = target.left + target.width / 2 - from.x;
  const dy = target.top + target.height / 2 - from.y;
  const b = body.getBBox();
  const sx = target.width / (b.width * k);
  const sy = target.height / (b.height * k);

  const { crouch, fly, pop } = OPENING;
  const opts = (delay: number, duration: number, easing = "linear"): KeyframeAnimationOptions => ({
    delay,
    duration,
    easing,
    fill: "both",
  });

  fig.animate(
    [{ transform: "none" }, { transform: `translate(0, ${14.69 * k}px) scale(1.05, 0.9)` }],
    { duration: crouch, easing: "cubic-bezier(.3, 0, .4, 1)" },
  );
  await wait(crouch);

  run.style.visibility = "hidden";
  air.style.visibility = "visible";
  shell.querySelector<HTMLElement>(".shell-body")!.style.visibility = "visible";
  shadow.style.visibility = "visible";

  const at = (tx: number, ty: number, r: number, kx: number, ky: number) =>
    `translate(${dx * tx}px, ${dy * ty}px) rotate(${LEAN * r}deg) scale(${1 - (1 - sx) * kx}, ${1 - (1 - sy) * ky})`;
  const landed = at(1, 1, 1, 1, 1);
  const flight = fig.animate(
    [
      ...FLIGHT.map(([offset, tx, ty, r, kx, ky]) => ({ offset, transform: at(tx, ty, r, kx, ky) })),
    ],
    opts(0, fly),
  );
  shadow.animate(
    [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scaleX(.4)" }],
    opts(0, 218, "ease-out"),
  );
  ink.animate([{ opacity: 1 }, { opacity: 0 }], opts(109, 234, "ease-in-out"));
  paper.animate([{ opacity: 1 }, { opacity: 0 }], opts(187, 359, "ease-in-out"));
  await flight.finished;

  // The swell: half again as wide for 70ms, then back to the dot's size.
  const swell = `translate(${dx}px, ${dy}px) rotate(${LEAN}deg) scale(${sx * 1.5}, ${sy * 1.35})`;
  await fig.animate(
    [{ transform: landed }, { offset: 0.35, transform: swell }, { transform: landed }],
    { duration: pop, fill: "forwards" },
  ).finished;

  // Hand over in the same frame: the body goes, the wordmark's own dot shows.
  shell.style.transition = "none";
  fig.style.visibility = "hidden";
  leave(shell);
}

/** Runs the opening once the app has mounted. Called from main.tsx. */
export async function playOpening() {
  const shell = document.getElementById("loading-shell");
  if (!shell) return;
  const root = document.documentElement;
  if (root.dataset.opening === "never") return leave(shell);

  const moving =
    root.dataset.opening === "always" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const target = await whenReady();

  // At least one stride, then the next planted foot.
  const t = cycleTime();
  const next = Math.max(OPENING.run, Math.ceil(t / STRIKE_EVERY) * STRIKE_EVERY);
  await wait(next - t);

  if (!moving || !target || document.hidden) return leave(shell);
  // The header may have moved while the Point was running: measure again.
  try {
    await jump(shell, dotInk() ?? target);
  } catch (error) {
    // Whatever went wrong, the shell must not stay over the app.
    console.error(error);
    leave(shell);
  }
}

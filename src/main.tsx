import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import "./styles/index.css";
import "./i18n";
import { ensureTranslations } from "./i18n";
import { isServerSnapshot } from "./prerender/snapshot";

/* The opening, played once: the figure runs one stride (--op-run, 640ms),
   vanishes, its body flies to the wordmark (--op-fly, 1456ms) and lands as the
   dot, which pops (--op-pop, 336ms). All three are declared in index.html.
   0.64 + 1.456 + 0.336 = 2.432s, then the 240ms fade. It was two strides
   (3.072s), cut to one: the opening plays on every launch, and what is seen
   that often should be short.

   It is the one number to move if the opening feels long or short: keep it
   equal to --rc-start + --op-run + --op-fly + --op-pop, and --op-run a whole
   number of strides so the figure is never cut mid-step. The shell must not
   leave before the dot has popped.

   The hold is not a preference, it fixes a defect. The shell used to be
   dismissed on the first frame after the bundle ran, and a warm
   service-worker load executes that bundle in under 200ms, the figure never
   took a single step. Nobody ever saw the animation, not "barely".

   src/assets/doodles/frames.test.ts asserts the sum and the whole strides. */
const SHELL_HOLD_MS = 2432;

// Hide loading shell once React mounts
const hideLoadingShell = () => {
  const shell = document.getElementById("loading-shell");
  if (shell) shell.classList.add("hidden");
};

// index.html ships static SEO tags for crawlers that never run JS. React 19
// auto-hoists the <SEOHead> tags but does not dedupe <meta>, so drop the
// static ones before mounting to avoid two og:title, two descriptions, etc.
document.querySelectorAll("[data-default-seo]").forEach((el) => el.remove());

const rootEl = document.getElementById("root");
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

if (rootEl && isServerSnapshot()) {
  void ensureTranslations()
    .then(() => import("./prerender/preload"))
    .then(({ preloadRoute }) => preloadRoute(window.location.pathname))
    .then(() => {
      hydrateRoot(rootEl, app, {
        onRecoverableError(error) {
          console.error(error);
        },
      });
    });
} else if (rootEl) {
  createRoot(rootEl).render(app);
}

/* Hide the shell once the app has mounted AND the opening is over.
   How much is left is measured against the RUN CYCLE'S OWN CLOCK, not against
   navigation. A CSS animation starts when its element is first rendered, and
   that is a long way after navigationStart, measured at 250ms on a cold
   production preview, not the "few milliseconds" this comment used to claim.
   Holding `SHELL_HOLD_MS` from navigation therefore cut a quarter of a stride
   off the end, which is exactly what the whole-stride arithmetic exists to
   avoid. `currentTime` on the frame's animation is the elapsed animation time,
   so the figure really does finish its last step and the dot lands.

   `performance.now()` remains the fallback for a browser without
   getAnimations, or for the frame where the animation has not started yet.

   A slow load has already spent the time and hands over immediately: this is a
   MINIMUM, it completes the wait rather than adding to it.

   A timer rather than an `animationend` on the shell: CSS animations pause in a
   backgrounded tab, the event would never fire, and the shell would still be
   there when the tab came back.

   Reduced motion no longer skips the hold. Losing the launch screen entirely
   is not what that setting asks for, it asks for no vestibular motion, and a
   held still image is not motion. The shell is shown and held either way; CSS
   alone decides whether the figure moves (index.html, run-cycle.css). Only an
   explicit "never" from Settings hands over immediately.

   `dataset.opening` is set before first paint by the inline script in
   index.html, so it is already there when this runs. */
const opening = document.documentElement.dataset.opening;

const cycleTime = () => {
  const frame = document.querySelector(".rc-f--1");
  const played = frame?.getAnimations?.()[0]?.currentTime;
  return typeof played === "number" ? played : performance.now();
};

const remaining =
  opening === "never" ? 0 : Math.max(0, SHELL_HOLD_MS - cycleTime());

if (remaining === 0) requestAnimationFrame(hideLoadingShell);
else window.setTimeout(hideLoadingShell, remaining);

// The service worker is registered by <UpdatePrompt> (src/components/domain),
// which owns the update banner. It used to be registered here, with a rule that
// silently reloaded the page when an update arrived within 10s of load, a
// reload nobody asked for, on an app whose data is entirely local. Nothing
// reloads now but the button in that banner.

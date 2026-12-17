import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import "./styles/index.css";
import "./i18n";
import { ensureTranslations } from "./i18n";
import { isServerSnapshot } from "./prerender/snapshot";
import { playOpening } from "./opening";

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

/* The opening: the Point runs until the app has drawn its header, then jumps
   into it and becomes the wordmark's dot (src/opening.ts). */
void playOpening();

// The service worker is registered by <UpdatePrompt> (src/components/domain),
// which owns the update banner. It used to be registered here, with a rule that
// silently reloaded the page when an update arrived within 10s of load, a
// reload nobody asked for, on an app whose data is entirely local. Nothing
// reloads now but the button in that banner.

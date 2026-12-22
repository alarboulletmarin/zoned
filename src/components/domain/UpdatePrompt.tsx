import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { useRegisterSW } from "virtual:pwa-register/react";

import { X } from "@/components/icons";
import {
  dismissUpdate,
  installUpdate,
  markUpdateReady,
  needsDocumentNavigation,
  retractUpdate,
  usePendingUpdate,
} from "@/lib/pendingUpdate";
import { afterInstall, applyWaitingUpdate, warmUpdate, watchForegroundUpdates, watchUpdateFound } from "@/lib/swUpdate";

/**
 * The service worker is registered in `prompt` mode: a new version installs in
 * the background, waits, and never replaces the running app without being
 * asked. Zoned keeps everything in the browser, plans, custom workouts,
 * simulations, so a reload in the middle of an edit would cost real work.
 *
 * Reload is the only code path in the app that reloads, from this banner or
 * from What's new (lib/pendingUpdate.ts). Everything else, including the check
 * on returning to the foreground, only ever moves the moment this banner
 * appears earlier. Later closes it for the session: the waiting worker stays
 * waiting, and the browser activates it once every tab of the app is closed.
 *
 * Le rechargement est le nôtre, pas celui du plugin (`applyWaitingUpdate`,
 * lib/swUpdate.ts dit pourquoi) : le sien attend un `controllerchange` que
 * le nouveau worker n'émet pas pour une page qu'aucun worker ne contrôlait,
 * et il ignore les mises à jour trouvées par le retour au premier plan. Le
 * bouton activait alors bien la nouvelle version, et la page ne bougeait
 * pas, bandeau compris. On écoute le worker lui-même : activé, on recharge.
 */
export function UpdatePrompt() {
  const { t } = useTranslation(["common", "content"]);
  const { pathname } = useLocation();
  const registration = useRef<ServiceWorkerRegistration | null>(null);
  const { ready, dismissed, releases, installing } = usePendingUpdate();

  // The banner is offered as soon as the browser finds a new worker, while it
  // still downloads (lib/swUpdate.ts, watchUpdateFound). Reload pressed before
  // the download ends waits for it, then activates as usual. State, not a ref:
  // the worker can be found before the effect below has run.
  const [found, setFound] = useState(false);
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_swUrl, r) {
      registration.current = r ?? null;
      if (!r) return;
      watchUpdateFound(r, () => {
        setFound(true);
        if (r.installing) void warmUpdate(r.installing.scriptURL);
      }, () => {
        setFound(false);
        retractUpdate();
      });
      // register() does not compare sw.js for a worker already registered, and
      // Chrome runs its own check about three seconds after the page loads.
      // Asking now finds a new version within the first request.
      void r.update().catch(() => {});
    },
  });

  // The registration is read through a getter, not captured: when this effect
  // runs, `onRegisteredSW` has not fired yet and the value is still null.
  useEffect(() => watchForegroundUpdates(() => registration.current), []);

  useEffect(() => {
    // `needRefresh` alone: a worker already waiting at load, which no `updatefound` announces.
    if (!needRefresh && !found) return;
    // Loaded here, not imported: the changelog data would otherwise ship on the startup path.
    void import("@/data/changelog").then(({ getLatestVersionString }) => markUpdateReady(() => {
      afterInstall(registration.current?.installing, () => {
        applyWaitingUpdate(
          registration.current?.waiting,
          () => {
            // Poste SKIP_WAITING au worker en attente ; l'argument n'est pas lu
            // par le plugin, le rechargement est tenu ici.
            void updateServiceWorker(true);
          },
          () => window.location.reload(),
          (listener) => {
            navigator.serviceWorker?.addEventListener("controllerchange", listener, { once: true });
          },
        );
      });
    }, getLatestVersionString()));
  }, [needRefresh, found, updateServiceWorker]);

  // What's new carries its own card while it is being read (/changelog, /en/changelog...).
  if (!ready || dismissed || pathname.endsWith("/changelog")) return null;

  const version = releases[0]?.version;

  return (
    <div className="zn-prompt zn-prompt--line" role="status">
      <p className="zn-prompt__title">
        {version ? t("pwa.updateReady", { version }) : t("pwa.updateTitle")}
      </p>
      <div className="zn-prompt__actions">
        <button type="button" className="zn-prompt__reload" onClick={installUpdate} disabled={installing} aria-busy={installing}>
          {installing ? t("pwa.updating") : t("pwa.update")}
        </button>
        <Link to="/changelog" reloadDocument={needsDocumentNavigation()} className="zn-prompt__link">
          {t("content:changelog.title")}
        </Link>
        <button
          type="button"
          onClick={dismissUpdate}
          aria-label={t("pwa.dismiss")}
          title={t("pwa.dismiss")}
          className="zn-prompt__dismiss"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}

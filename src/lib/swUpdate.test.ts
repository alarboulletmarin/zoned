/**
 * The foreground check exists to make the banner appear on a resumed PWA, and
 * it has exactly one way to go wrong in production: asking too often. Requests
 * for `sw.js` bypass the HTTP cache, so a listener without a floor turns every
 * app-switch into a network round-trip, on mobile, on someone else's data.
 *
 * The other cases are the ones that would throw rather than misbehave: a
 * registration that has not arrived yet, and an `update()` that rejects because
 * the device is offline.
 */

import { describe, expect, mock, test } from "bun:test";
import { readFileSync } from "node:fs";

import { UPDATE_CHECK_INTERVAL_MS, afterInstall, createUpdateChecker, precachedAssets, warmUpdate, watchUpdateFound } from "./swUpdate";

/** A clock the test moves by hand. */
function fakeClock(start = 1_000_000) {
  let value = start;
  return {
    now: () => value,
    advance: (ms: number) => {
      value += ms;
    },
  };
}

function fakeRegistration(update: () => Promise<unknown> = () => Promise.resolve()) {
  return { update: mock(update) };
}

describe("createUpdateChecker", () => {
  test("asks when the app becomes visible", () => {
    const clock = fakeClock();
    const registration = fakeRegistration();
    const check = createUpdateChecker(() => registration, clock.now);

    clock.advance(UPDATE_CHECK_INTERVAL_MS);

    expect(check(true)).toBe(true);
    expect(registration.update).toHaveBeenCalledTimes(1);
  });

  test("stays quiet when the app goes to the background", () => {
    const clock = fakeClock();
    const registration = fakeRegistration();
    const check = createUpdateChecker(() => registration, clock.now);

    clock.advance(UPDATE_CHECK_INTERVAL_MS);

    expect(check(false)).toBe(false);
    expect(registration.update).not.toHaveBeenCalled();
  });

  test("does not ask right after subscribing, the page load already compared sw.js", () => {
    const clock = fakeClock();
    const registration = fakeRegistration();
    const check = createUpdateChecker(() => registration, clock.now);

    expect(check(true)).toBe(false);
    expect(registration.update).not.toHaveBeenCalled();
  });

  test("two returns inside a minute are one request", () => {
    const clock = fakeClock();
    const registration = fakeRegistration();
    const check = createUpdateChecker(() => registration, clock.now);

    clock.advance(UPDATE_CHECK_INTERVAL_MS);
    expect(check(true)).toBe(true);

    clock.advance(UPDATE_CHECK_INTERVAL_MS - 1);
    expect(check(true)).toBe(false);

    expect(registration.update).toHaveBeenCalledTimes(1);
  });

  test("asks again once the floor has passed", () => {
    const clock = fakeClock();
    const registration = fakeRegistration();
    const check = createUpdateChecker(() => registration, clock.now);

    clock.advance(UPDATE_CHECK_INTERVAL_MS);
    check(true);

    clock.advance(UPDATE_CHECK_INTERVAL_MS);
    expect(check(true)).toBe(true);

    expect(registration.update).toHaveBeenCalledTimes(2);
  });

  test("survives a registration that has not arrived yet", () => {
    const clock = fakeClock();
    const check = createUpdateChecker(() => null, clock.now);

    clock.advance(UPDATE_CHECK_INTERVAL_MS);

    expect(() => check(true)).not.toThrow();
    expect(check(true)).toBe(false);
  });

  test("reads the registration through the getter, not at build time", () => {
    const clock = fakeClock();
    const registration = fakeRegistration();
    // Null at subscribe time, as it always is in the real app: `onRegisteredSW`
    // has not fired when the effect runs.
    let current: ReturnType<typeof fakeRegistration> | null = null;
    const check = createUpdateChecker(() => current, clock.now);

    current = registration;
    clock.advance(UPDATE_CHECK_INTERVAL_MS);

    expect(check(true)).toBe(true);
    expect(registration.update).toHaveBeenCalledTimes(1);
  });

  test("swallows an update() that rejects offline", () => {
    const clock = fakeClock();
    const registration = fakeRegistration(() => Promise.reject(new Error("offline")));
    const check = createUpdateChecker(() => registration, clock.now);

    clock.advance(UPDATE_CHECK_INTERVAL_MS);

    expect(() => check(true)).not.toThrow();
    expect(registration.update).toHaveBeenCalledTimes(1);
  });
});

// ── Le bouton Mettre à jour ────────────────────────────────────────────────

import { ACTIVATION_TIMEOUT_MS, applyWaitingUpdate } from "./swUpdate";

/** Un worker en attente dont le test fait avancer l'état. */
function fakeWaiting() {
  const listeners: Array<() => void> = [];
  const worker = {
    state: "installed",
    addEventListener: (_type: "statechange", listener: () => void) => {
      listeners.push(listener);
    },
    become(state: string) {
      worker.state = state;
      for (const listener of listeners) listener();
    },
  };
  return worker;
}

/** Les trois canaux, chacun déclenché à la main. */
function harness(waiting: ReturnType<typeof fakeWaiting> | null) {
  const skipWaiting = mock(() => {});
  const reload = mock(() => {});
  let controllerChange: (() => void) | null = null;
  let timer: { fn: () => void; ms: number } | null = null;
  applyWaitingUpdate(
    waiting,
    skipWaiting,
    reload,
    (listener) => {
      controllerChange = listener;
    },
    (fn, ms) => {
      timer = { fn, ms };
    },
  );
  return {
    skipWaiting,
    reload,
    fireControllerChange: () => controllerChange?.(),
    fireTimeout: () => timer?.fn(),
    timerMs: () => timer?.ms,
  };
}

describe("applyWaitingUpdate", () => {
  test("demande l'activation, et ne recharge pas avant qu'elle soit faite", () => {
    const waiting = fakeWaiting();
    const h = harness(waiting);
    expect(h.skipWaiting).toHaveBeenCalledTimes(1);
    expect(h.reload).toHaveBeenCalledTimes(0);

    waiting.become("activating");
    expect(h.reload).toHaveBeenCalledTimes(0);

    waiting.become("activated");
    expect(h.reload).toHaveBeenCalledTimes(1);
  });

  test("recharge sur controllerchange quand il arrive le premier", () => {
    const waiting = fakeWaiting();
    const h = harness(waiting);
    h.fireControllerChange();
    expect(h.reload).toHaveBeenCalledTimes(1);
  });

  test("une seule fois, quel que soit le nombre de signaux", () => {
    const waiting = fakeWaiting();
    const h = harness(waiting);
    waiting.become("activated");
    h.fireControllerChange();
    h.fireTimeout();
    waiting.become("redundant");
    expect(h.reload).toHaveBeenCalledTimes(1);
  });

  test("le délai recharge quand aucun signal ne vient", () => {
    const waiting = fakeWaiting();
    const h = harness(waiting);
    expect(h.timerMs()).toBe(ACTIVATION_TIMEOUT_MS);
    h.fireTimeout();
    expect(h.reload).toHaveBeenCalledTimes(1);
  });

  test("un worker devenu redondant recharge aussi", () => {
    const waiting = fakeWaiting();
    const h = harness(waiting);
    waiting.become("redundant");
    expect(h.reload).toHaveBeenCalledTimes(1);
  });

  test("sans worker en attente, rien à activer : on recharge tout de suite", () => {
    const h = harness(null);
    expect(h.skipWaiting).toHaveBeenCalledTimes(0);
    expect(h.reload).toHaveBeenCalledTimes(1);
  });
});

/** Un worker dont on change l'état à la main. */
function installingWorker(state = "installing") {
  const listeners: (() => void)[] = [];
  return {
    state,
    addEventListener(_type: "statechange", listener: () => void) {
      listeners.push(listener);
    },
    become(next: string) {
      this.state = next;
      for (const listener of listeners) listener();
    },
  };
}

function foundRegistration(active: boolean) {
  const listeners: (() => void)[] = [];
  return {
    active: active ? {} : null,
    installing: null as ReturnType<typeof installingWorker> | null,
    waiting: null as unknown,
    addEventListener(_type: "updatefound", listener: () => void) {
      listeners.push(listener);
    },
    find(worker: ReturnType<typeof installingWorker>) {
      this.installing = worker;
      for (const listener of listeners) listener();
    },
  };
}

describe("watchUpdateFound", () => {
  test("signale la nouvelle version dès qu'elle se télécharge", () => {
    const r = foundRegistration(true);
    const found = mock(() => {});
    watchUpdateFound(r, found, () => {});
    expect(found).toHaveBeenCalledTimes(0);
    r.find(installingWorker());
    expect(found).toHaveBeenCalledTimes(1);
  });

  test("un worker déjà en téléchargement avant l'abonnement compte aussi", () => {
    const r = foundRegistration(true);
    r.installing = installingWorker();
    const found = mock(() => {});
    watchUpdateFound(r, found, () => {});
    expect(found).toHaveBeenCalledTimes(1);
  });

  test("la première installation n'est pas une mise à jour", () => {
    const r = foundRegistration(false);
    const found = mock(() => {});
    watchUpdateFound(r, found, () => {});
    r.find(installingWorker());
    expect(found).toHaveBeenCalledTimes(0);
  });

  test("un téléchargement qui échoue retire l'offre", () => {
    const r = foundRegistration(true);
    const failed = mock(() => {});
    watchUpdateFound(r, () => {}, failed);
    const worker = installingWorker();
    r.find(worker);
    r.installing = null;
    worker.become("redundant");
    expect(failed).toHaveBeenCalledTimes(1);
  });

  test("un worker remplacé par un plus neuf ne retire rien", () => {
    const r = foundRegistration(true);
    const found = mock(() => {});
    const failed = mock(() => {});
    watchUpdateFound(r, found, failed);
    const older = installingWorker();
    r.find(older);
    r.find(installingWorker());
    older.become("redundant");
    expect(found).toHaveBeenCalledTimes(2);
    expect(failed).toHaveBeenCalledTimes(0);
  });

  test("un worker installé puis activé ne retire rien", () => {
    const r = foundRegistration(true);
    const failed = mock(() => {});
    watchUpdateFound(r, () => {}, failed);
    const worker = installingWorker();
    r.find(worker);
    r.installing = null;
    r.waiting = worker;
    worker.become("installed");
    worker.become("activated");
    expect(failed).toHaveBeenCalledTimes(0);
  });
});

describe("afterInstall", () => {
  test("Recharger pendant le téléchargement attend sa fin", () => {
    const worker = installingWorker();
    const ready = mock(() => {});
    afterInstall(worker, ready);
    expect(ready).toHaveBeenCalledTimes(0);
    worker.become("installed");
    expect(ready).toHaveBeenCalledTimes(1);
    worker.become("activating");
    worker.become("activated");
    expect(ready).toHaveBeenCalledTimes(1);
  });

  test("déjà installé, ou rien qui se télécharge : tout de suite", () => {
    const ready = mock(() => {});
    afterInstall(null, ready);
    afterInstall(installingWorker("installed"), ready);
    expect(ready).toHaveBeenCalledTimes(2);
  });

  test("un téléchargement qui échoue rend la main aussi", () => {
    const worker = installingWorker();
    const ready = mock(() => {});
    afterInstall(worker, ready);
    worker.become("redundant");
    expect(ready).toHaveBeenCalledTimes(1);
  });
});

describe("warmUpdate, the page downloading the new version", () => {
  // Both spellings Workbox writes, minified and not; the rest is not hashed.
  const script = 'x([{url:"index.html",revision:"1"},{url:"assets/a-1.js",revision:null},{"url": "assets/b-2.css"},{url:"favicon.svg",revision:"2"}])';
  const getter = (answer: (url: string) => Promise<Response>) => mock(answer) as unknown as typeof fetch & ReturnType<typeof mock>;

  test("lists the hashed files only", () => {
    expect(precachedAssets(script)).toEqual(["/assets/a-1.js", "/assets/b-2.css"]);
    expect(precachedAssets("")).toEqual([]);
  });

  test("asks for every file without waiting for the previous one", async () => {
    const release: (() => void)[] = [];
    const get = getter((url) =>
      url === "/sw.js" ? Promise.resolve(new Response(script)) : new Promise((resolve) => release.push(() => resolve(new Response("")))));
    const done = warmUpdate("/sw.js", get);
    await Bun.sleep(0);
    expect(release).toHaveLength(2);
    release.forEach((go) => go());
    await done;
  });

  test("offline, or one file failing: never throws", async () => {
    await warmUpdate("/sw.js", getter(() => Promise.reject(new Error("offline"))));
    const get = getter((url) => (url === "/assets/a-1.js" ? Promise.reject(new Error("cut")) : Promise.resolve(new Response(script))));
    await warmUpdate("/sw.js", get);
    expect(get).toHaveBeenCalledTimes(3);
  });

  // A Workbox upgrade would drop patches/workbox-precaching without a word.
  test("the installed Workbox takes several files at a time", () => {
    const source = readFileSync(new URL("../../node_modules/workbox-precaching/PrecacheController.js", import.meta.url), "utf8");
    expect(source).toContain("Array.from({ length: 4 }, lane)");
  });
});

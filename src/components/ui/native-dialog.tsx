/**
 * The native <dialog> engine, shared by every modal surface in the app.
 *
 * `showModal()` hands over the four things a modal is hard to get right:
 * the top layer (so there is no z-index left to arbitrate), the focus trap,
 * Escape, and the focus returning to whatever was focused before the panel
 * opened. `MobileMenu.tsx` proved it on the full-screen menu; this file is the
 * same move made reusable for the dialog and sheet primitives, the command
 * palette and the share sheet.
 *
 * Four things the platform does NOT give, so they are written here:
 *
 *   1. The scroll lock. Refcounted, because two panels can overlap, the
 *      mobile menu hands off to the command palette while its own `close`
 *      event is still queued. Two independent locks would each save the body's
 *      overflow at a moment the other had already changed it, and the loser
 *      would restore `hidden` for good.
 *   2. The cleanup when the panel unmounts. Removing an open <dialog> from the
 *      DOM fires NO `close` event, so an effect that waits for one never runs:
 *      that is exactly how the mobile menu left the desktop page permanently
 *      unscrollable after crossing 1024px with the panel open.
 *   3. Dismissal by clicking the scene. A click on the ::backdrop is reported
 *      on the <dialog> itself, so it is told apart by comparing the pointer to
 *      the panel's own rectangle.
 *   4. Keeping the toasts on top. The top layer is not a z-index, so an open
 *      panel paints over `sonner` whatever it stacks at; the toast layer is
 *      re-promoted after every showModal().
 *
 * There is no `role="dialog"` and no `aria-modal` here: a <dialog> shown with
 * showModal() carries both from the platform, and the rule on this project is
 * that a declared role owes its keyboard contract. This one's contract is the
 * browser's.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
} from "react";

/* ── the scroll lock ──────────────────────────────────────────────────── */

let openPanels = 0;
let restoreOverflow = "";

function lockScroll() {
  if (openPanels++ === 0) {
    restoreOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
}

function unlockScroll() {
  if (openPanels > 0 && --openPanels === 0) {
    document.body.style.overflow = restoreOverflow;
  }
}

/**
 * Hold the page still while `active`. The count is shared with every other
 * panel, so the body is only handed back once the last one has gone, and the
 * cleanup runs on unmount, which is the case no `close` event ever covers.
 */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    lockScroll();
    return () => unlockScroll();
  }, [active]);
}

/* ── the toasts ───────────────────────────────────────────────────────── */

/**
 * Lift the toast layer back above the panel that just opened.
 *
 * The top layer is not a z-index, it is a different plane: an open modal
 * paints over the whole document, so `sonner`'s toaster, z-index 999999999
 * and all, ends up behind the backdrop. The share sheet reports every one of
 * its four actions with a toast, so that feedback simply disappeared.
 *
 * A `popover` is the one other way into the top layer, and the top layer is
 * ordered by promotion, so the layer is re-promoted after every showModal():
 * the panel goes up, then the toasts go up again on top of it. The attribute
 * is only set the first time a modal opens, before that the wrapper is an
 * ordinary zero-size div and the toaster behaves exactly as it always has.
 *
 * The toasts are inert while a modal is open, so they are read and not
 * clicked. That is what Radix did too: it parked `pointer-events: none` on the
 * body for the life of the dialog.
 */
function raiseToastLayer() {
  const layer = document.querySelector<HTMLElement>(".zn-toast-layer");
  if (!layer) return;
  try {
    if (!layer.hasAttribute("popover")) layer.setAttribute("popover", "manual");
    if (layer.matches(":popover-open")) layer.hidePopover();
    layer.showPopover();
  } catch {
    // No popover support: the toast stays under the panel, which is a lost
    // message rather than a broken page. Nothing else depends on this.
  }
}

/**
 * Redescendre la couche quand plus aucune modale n'est ouverte.
 *
 * Sans cela elle reste promue pour la vie de la page : une fois la premiere
 * feuille ouverte, la couche ne quitte plus la top layer. Ce n'etait pas
 * visible tant que rien n'en dependait, mais `toast.css` lit maintenant
 * `:popover-open` pour savoir qu'une modale occupe l'ecran, et cet etat doit
 * donc dire la verite.
 *
 * A appeler APRES `dialog.close()` : le dialogue qui se ferme compte encore
 * parmi les `dialog[open]` tant qu'il n'est pas ferme, et une feuille ouverte
 * par une autre doit garder la couche au-dessus d'elle.
 *
 * L'attribut PART, il ne suffit pas de refermer le popover : la feuille de
 * style de l'agent pose `[popover]:not(:popover-open) { display: none }`, donc
 * une couche refermee mais toujours marquee cache tous les toasts suivants.
 * Sans l'attribut, elle redevient le div ordinaire qu'elle etait au premier
 * chargement, et son z-index la tient au-dessus de la page.
 */
function lowerToastLayer() {
  if (document.querySelector("dialog[open]")) return;
  const layer = document.querySelector<HTMLElement>(".zn-toast-layer");
  if (!layer?.hasAttribute("popover")) return;
  try {
    if (layer.matches(":popover-open")) layer.hidePopover();
  } catch {
    // Comme au-dessus : pas de support popover, rien a defaire.
  }
  layer.removeAttribute("popover");
}

/* ── where a floating child belongs ───────────────────────────────────── */

const DialogContainerContext = createContext<HTMLElement | null>(null);

/**
 * The open <dialog> a component is rendered inside, or null at the page level.
 *
 * A modal dialog sits in the top layer, above everything the document can
 * paint, so a popover portalled to `document.body`, a date picker, a select,
 * a tooltip, would open *behind* the panel that asked for it. Radix's
 * `Portal` takes a `container`, and this is the answer to hand it.
 */
export function useDialogContainer() {
  return useContext(DialogContainerContext);
}

/* ── la sortie ────────────────────────────────────────────────────────── */

/**
 * Garder le panneau monté le temps de sa sortie.
 *
 * Origine : un panneau repart d'où il est venu, il ne disparaît pas net. Les
 * surfaces sont montées seulement ouvertes (la feuille de partage tient 37
 * gabarits), donc fermer les démontait sur-le-champ, sans élément sur quoi
 * jouer une sortie. Ici `open` qui passe à faux laisse le nœud en place avec
 * `closing`, le CSS joue la sortie sous `data-state="closed"`, et `finish`
 * (à `animationend` du panneau) le démonte. Le minuteur est le filet pour un
 * navigateur où l'animation ne part pas.
 */
export function usePresence(open: boolean) {
  const [shown, setShown] = useState(open);
  // Rouvrir pendant la sortie reprend le même nœud, sans le démonter.
  if (open && !shown) setShown(true);
  const closing = !open && shown;

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => setShown(false), 400);
    return () => window.clearTimeout(timer);
  }, [closing]);

  return {
    present: shown,
    closing,
    /** À brancher sur `onAnimationEnd` du panneau : seule SA fin compte. */
    onAnimationEnd: (event: { target: EventTarget; currentTarget: EventTarget }) => {
      if (closing && event.target === event.currentTarget) setShown(false);
    },
  };
}

/**
 * La dernière valeur non nulle. Un appelant qui remet sa sélection à null en
 * fermant (la séance cliquée, la cible d'une feuille) démonterait le contenu
 * avant que sa sortie (`usePresence`) ait pu se jouer : il le garde ainsi
 * le temps de partir.
 */
export function useHeld<T>(value: T | null | undefined): T | null {
  const held = useRef<T | null>(value ?? null);
  if (value != null) held.current = value;
  return value ?? held.current;
}

/* ── the element ──────────────────────────────────────────────────────── */

export interface NativeDialogProps extends Omit<ComponentProps<"dialog">, "open"> {
  /** Raised for Escape, the ::backdrop, and any close() from inside. */
  onDismiss?: () => void;
  /**
   * Where the focus lands at the opening, instead of the first control.
   *
   * The dialog focusing steps of showModal() pick the first focusable
   * descendant, and when that is a text field the phone answers with its
   * keyboard, and often a zoom: the panel opens ON a question the user did
   * not ask. Pointed at a container (with `tabIndex={-1}`, see
   * `MobileMenu.tsx` for the same move), the panel opens quiet and the
   * fields wait to be tapped. The `autofocus` attribute is set on it BEFORE
   * showModal(), so the browser's own steps land there and the field is never
   * focused, not even for the instant it would take to summon the keyboard.
   */
  initialFocus?: RefObject<HTMLElement | null>;
}

export function NativeDialog({
  onDismiss,
  onMouseDown,
  initialFocus,
  children,
  ref: outerRef,
  ...props
}: NativeDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  // The caller's ref (a sheet that measures itself) shares the element with
  // ours. Left in `props`, it would be spread after ours and replace it.
  const setRef = useCallback(
    (element: HTMLDialogElement | null) => {
      ref.current = element;
      if (typeof outerRef === "function") outerRef(element);
      else if (outerRef) outerRef.current = element;
    },
    [outerRef],
  );
  const [container, setContainer] = useState<HTMLElement | null>(null);

  // Read at event time, never as a dependency: the effect below must run once
  // and only once, or showModal would fire again on every parent re-render.
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  const focusTarget = useRef(initialFocus);
  focusTarget.current = initialFocus;

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleClose = () => {
      // `close()` does not fire its event synchronously, it queues it. So the
      // cleanup below can close the element, a remount can reopen it, and OUR
      // close event is only then delivered, to the listener the remount just
      // attached. A close event on an element that is open again is that echo,
      // never a dismissal. Without this the panel closed the instant it
      // opened, under React's development double-invoke.
      if (dialog.open) return;
      dismiss.current?.();
    };
    dialog.addEventListener("close", handleClose);
    // Échap passe par le parent au lieu de fermer l'élément sur place : c'est
    // le parent qui démonte, après la sortie (`usePresence`). Le navigateur
    // peut refuser l'annulation (deux Échap sans geste entre eux) ; le
    // `close` qui suit ferme alors net, ce qui reste une fermeture correcte.
    const handleCancel = (event: Event) => {
      if (!dismiss.current) return;
      event.preventDefault();
      dismiss.current();
    };
    dialog.addEventListener("cancel", handleCancel);
    const target = focusTarget.current?.current ?? null;
    if (target) target.setAttribute("autofocus", "");
    dialog.showModal();
    // The attribute is the browser's cue; the call is the fallback for one
    // that ignores an autofocus set by script, and it is harmless otherwise.
    if (target) target.focus({ preventScroll: true });
    raiseToastLayer();
    lockScroll();
    setContainer(dialog);

    return () => {
      // The listener goes first: closing here is us tidying up, not the user
      // dismissing, and calling back into a parent that is already unmounting
      // would be a loop. Then the lock is released, the cleanup that no
      // `close` event would ever have triggered, and the element is closed by
      // hand, which is what releases the top layer and hands the focus back.
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("cancel", handleCancel);
      unlockScroll();
      dialog.close();
      lowerToastLayer();
    };
  }, []);

  return (
    <dialog
      ref={setRef}
      onMouseDown={(event: ReactMouseEvent<HTMLDialogElement>) => {
        onMouseDown?.(event);
        if (event.defaultPrevented) return;
        // Anything inside the panel reports itself as the target; only the
        // ::backdrop reports the dialog. Dismissing on mousedown rather than
        // click is what Radix did, and it also means a drag that starts inside
        // the panel and is released on the scene never closes it.
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        const insidePanel =
          event.clientX >= box.left &&
          event.clientX <= box.right &&
          event.clientY >= box.top &&
          event.clientY <= box.bottom;
        if (insidePanel) return;
        // React démonte avant que le navigateur ait fini ce mousedown : son
        // action par défaut déplacerait alors le focus vers `body`, par-dessus
        // celui que close() vient de rendre au bouton d'ouverture.
        event.preventDefault();
        // Même chemin qu'Échap : le parent ferme, la sortie se joue.
        if (dismiss.current) dismiss.current();
        else event.currentTarget.close();
      }}
      {...props}
    >
      <DialogContainerContext.Provider value={container}>
        {children}
      </DialogContainerContext.Provider>
    </dialog>
  );
}

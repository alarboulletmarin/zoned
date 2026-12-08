import { useLayoutEffect, useState } from "react";

type Measured = Pick<HTMLElement, "offsetHeight" | "style">;

/**
 * Keeps an element at the tallest height it has reached, by writing it into
 * `--zn-tallest`. The stylesheet decides what to do with it (`sheet.css`
 * turns it into a `min-block-size`, under the sheet's own cap), so the cap
 * lives in one place. A box that only grows never sees its free edge come
 * back down: a bottom sheet whose top edge stays where the finger left it.
 *
 * The observer fires when the box changes size; once the variable holds the
 * box up, shrinking content no longer changes the box, so it stays quiet.
 * Returns the cleanup.
 */
export function keepTallest(
  element: Measured,
  Observer: typeof ResizeObserver = ResizeObserver,
): () => void {
  let tallest = 0;
  const observer = new Observer(() => {
    const height = element.offsetHeight;
    if (height <= tallest) return;
    tallest = height;
    element.style.setProperty("--zn-tallest", `${height}px`);
  });
  observer.observe(element as unknown as Element);
  return () => {
    observer.disconnect();
    element.style.removeProperty("--zn-tallest");
  };
}

/** `keepTallest` on the element the returned callback ref receives, while `enabled`. */
export function useTallestHeight<T extends HTMLElement>(enabled: boolean) {
  const [element, setElement] = useState<T | null>(null);
  useLayoutEffect(() => {
    if (!enabled || !element) return;
    return keepTallest(element);
  }, [enabled, element]);
  return setElement;
}

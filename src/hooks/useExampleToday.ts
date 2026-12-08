import { useEffect, useState } from "react";
import { isoDateOnly } from "@/lib/planDates";
import { isServerSnapshot } from "@/prerender/snapshot";

// Build day, injected by Vite in both the client and the prerender bundle
// (vite.config.ts, vite.ssr.config.ts), so the examples in the static HTML
// and in the first client render carry the same date.
declare const __BUILD_DAY__: string | undefined;
const BUILD_DAY = typeof __BUILD_DAY__ === "string" && __BUILD_DAY__.length > 0 ? __BUILD_DAY__ : undefined;

/**
 * Today, for the dated examples. They must stay valid in a browser that keeps
 * the page open for months: the static HTML uses the build day, the client
 * moves to today.
 */
export function useExampleToday(): string {
  const [today, setToday] = useState(() => (isServerSnapshot() && BUILD_DAY) || isoDateOnly(new Date()));
  useEffect(() => {
    setToday(isoDateOnly(new Date()));
  }, []);
  return today;
}

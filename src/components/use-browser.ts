import { useMemo, useSyncExternalStore } from "react";

const dayNow = () => new Date().toDateString();
/** A page left open overnight moves on to the new day when someone looks at it again. */
function onLook(update: () => void) {
  document.addEventListener("visibilitychange", update);
  return () => document.removeEventListener("visibilitychange", update);
}

/** Today on this device. Undefined while the server draws the page, because it does not know the reader's day. */
export function useToday(): Date | undefined {
  const day = useSyncExternalStore(onLook, dayNow, () => "");
  return useMemo(() => (day ? new Date(day) : undefined), [day]);
}

/** From this width on, the recruiter's page has room for a panel beside the list. */
export const WIDE = "(min-width: 64rem)";
function onResize(update: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}
export const useWide = () => useSyncExternalStore(onResize, () => window.matchMedia(WIDE).matches, () => false);

import { useSyncExternalStore } from "react";

function watch(update: () => void) {
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  return () => {
    window.removeEventListener("online", update);
    window.removeEventListener("offline", update);
  };
}

export function useOnline(): boolean {
  return useSyncExternalStore(watch, () => navigator.onLine, () => true);
}

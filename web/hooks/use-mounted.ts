import * as React from "react";

const subscribe = () => () => {};

/** False during SSR and hydration, true afterwards, without a setState-in-effect. */
export function useMounted(): boolean {
  return React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

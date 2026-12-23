import type { ComponentType } from "react";

/** Adapta un import dinámico con export nombrado a `route.lazy`. */
export function lazyPage<K extends string>(
  load: () => Promise<Record<K, ComponentType>>,
  name: K,
) {
  return async () => ({ Component: (await load())[name] });
}

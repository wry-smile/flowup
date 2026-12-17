import { createHydrateRefs, HydrateCore } from './hydrate.core'

export class HydrateStore<T extends object> extends HydrateCore<T> {
  constructor(defaults: T) {
    super(
      defaults,
      createHydrateRefs(defaults, (_key, value) => ({ value })),
    )
  }
}

export function createHydrateStore<T extends object>(defaults: T): HydrateStore<T> {
  return new HydrateStore(defaults)
}

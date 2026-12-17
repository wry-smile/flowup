import type { Accessor, Setter } from 'solid-js'
import type { HydrateRefs, HydrateStore } from './hydrate.core'
import { createSignal, flush } from 'solid-js'
import { createHydrateRefs, HydrateCore } from './hydrate.core'

export type SolidHydrateRef<T> = [Accessor<T>, Setter<T>]
export type SolidHydrateRefs<T extends object> = {
  [K in keyof T]-?: SolidHydrateRef<T[K]>
}
export type SolidHydrateStore<T extends object> = HydrateStore<T, SolidHydrateRefs<T>>

export function createSolidHydrateStore<T extends object>(defaults: T): SolidHydrateStore<T> {
  const refs = Object.create(null) as SolidHydrateRefs<T>
  const cells = createHydrateRefs<T, HydrateRefs<T>>(defaults, (key, initial) => {
    // Solid 2 treats a function initializer as a derived signal. Node values are data.
    const [read, write] = createSignal<T[typeof key]>(initial as Exclude<typeof initial, Function>)
    refs[key] = [read, write]
    return {
      get value() {
        return read()
      },
      set value(value) {
        write(() => value)
      },
    }
  })
  const core = new HydrateCore(defaults, cells, {
    transaction(fn) {
      fn()
      flush()
    },
  })
  return {
    state: core.state,
    refs,
    hydrate: core.hydrate,
    reset: core.reset,
    get: core.get,
    set: core.set,
    patch: core.patch,
    commit(target) {
      flush()
      core.commit(target)
    },
    getSnapshot() {
      flush()
      return core.getSnapshot()
    },
  }
}

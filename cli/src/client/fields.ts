import type { HydrateStore } from './hydrate.core'
import type { ValidationRules } from './validation'
import { fieldError } from './validation'
import { getHydrateKeys } from './hydrate.core'

export interface Field<V> {
  value(): V
  setValue(value: V): void
  readonly required: boolean
  error(): string | undefined
}

export type Fields<T extends object> = { [K in keyof T]-?: Field<T[K]> }

/** Optional reactive hints. Reading an error has no side effects. */
export function createFields<T extends object>(
  data: Pick<HydrateStore<T>, 'get' | 'set' | 'state'>,
  rules?: ValidationRules<NoInfer<T>>,
): Fields<T> {
  function field<K extends keyof T>(key: K): Field<T[K]> {
    const rule = rules?.[key]
    const value = () => data.get(key)
    return {
      value,
      setValue: next => data.set(key, next),
      required: !!rule?.required,
      error: () => fieldError<T, K>(rule, value(), data.state),
    }
  }
  return Object.fromEntries(getHydrateKeys(data.state).map(key => [key, field(key)])) as Fields<T>
}

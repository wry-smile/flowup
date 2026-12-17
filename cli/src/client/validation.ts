import type { HydrateSource } from './hydrate.core'
import { cloneHydrateValue, getHydrateKeys } from './hydrate.core'

export interface FieldRule<T extends object, K extends keyof T> {
  required?: boolean | string
  /** Return a message for invalid input, or undefined for success. */
  validate?: (value: T[K], values: Readonly<T>) => string | undefined
}
export type ValidationRules<T extends object> = {
  [K in keyof T]?: FieldRule<T, K>
}

export function fieldError<T extends object, K extends keyof T>(
  rule: FieldRule<T, K> | undefined,
  value: T[K],
  values: Readonly<T>,
) {
  if (
    rule?.required &&
    (value == null ||
      (typeof value === 'string' && !value.trim()) ||
      (Array.isArray(value) && !value.length))
  )
    return typeof rule.required === 'string' ? rule.required : 'Required'
  return rule?.validate?.(value, values)
}

type NodeDefaults<T extends object> = {
  [K in keyof T]-?: {
    value: T[K]
    required?: boolean
    validate?: (this: HydrateSource<T>, value: unknown) => boolean
  }
}

export function nodeDefaults<T extends object>(
  defaults: T,
  rules?: ValidationRules<T>,
): NodeDefaults<T> {
  function property<K extends keyof T>(key: K): NodeDefaults<T>[K] {
    const rule = rules?.[key]
    const value = cloneHydrateValue(defaults[key])
    if (!rule) return { value }
    return {
      value,
      required: !!rule.required,
      validate(input) {
        // The editor can supply text from a control or the persisted node value.
        if (typeof input === 'string' && typeof value === 'number') {
          if (!input.trim() || !Number.isFinite(Number(input))) return false
          input = Number(input)
        }
        if (typeof input === 'string' && typeof value === 'boolean') {
          if (input !== 'true' && input !== 'false') return false
          input = input === 'true'
        }
        const values = { ...defaults }
        for (const k of getHydrateKeys(defaults)) {
          if (this && Object.hasOwn(this, k)) values[k] = this[k] as T[typeof k]
        }
        values[key] = input as T[K]
        return fieldError<T, K>(rule, values[key], values) === undefined
      },
    }
  }
  const entries = getHydrateKeys(defaults).map(key => [key, property(key)])
  return Object.fromEntries(entries) as NodeDefaults<T>
}

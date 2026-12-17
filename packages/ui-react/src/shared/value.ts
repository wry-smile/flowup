import { useRef, useState } from 'react'
import { resolveValue, type ValueProps, type CheckedProps } from '../core/control'

function useField<T>(
  present: boolean,
  external: T | undefined,
  initial: T | undefined,
  empty: T,
  onChange?: (value: T) => void,
) {
  const controlled = useRef(present).current
  const [local, setLocal] = useState(() => initial ?? empty)
  function change(next: T) {
    if (!controlled) setLocal(() => next)
    onChange?.(next)
  }
  return [resolveValue(controlled, external, local, empty), change] as const
}
export function useValue<T>(props: ValueProps<T>, empty: T) {
  return useField('value' in props, props.value, props.defaultValue, empty, props.onChange)
}
export function useChecked(props: CheckedProps) {
  return useField('checked' in props, props.checked, props.defaultChecked, false, props.onChange)
}

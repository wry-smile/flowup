import { createSignal, untrack } from 'solid-js'
import { resolveValue, type CheckedProps, type ValueProps } from '../core/control'

/** A supplied prop stays controlled even if the parent resets it to undefined. */
export function createValue<T>(props: ValueProps<T>, empty: T) {
  const controlled = 'value' in props
  const [local, setLocal] = createSignal({ value: untrack(() => props.defaultValue ?? empty) })
  const read = () => resolveValue(controlled, props.value, local().value, empty)
  function change(value: T) {
    if (!controlled) setLocal({ value })
    props.onChange?.(value)
  }
  return [read, change] as const
}

export function createChecked(props: CheckedProps) {
  const [local, setLocal] = createSignal(untrack(() => props.defaultChecked ?? false))
  const controlled = 'checked' in props
  const read = () => resolveValue(controlled, props.checked, local(), false)
  function change(checked: boolean) {
    if (!controlled) setLocal(checked)
    props.onChange?.(checked)
  }
  return [read, change] as const
}

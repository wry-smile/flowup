import { computed, nextTick, getCurrentInstance, shallowRef } from 'vue'
import { resolveValue } from '../core/control'

// Vue declares absent props on the props proxy. Check the parent's binding once.
export function useField<T>(
  key: 'checked' | 'value' | 'open' | 'type',
  read: () => T | undefined,
  initial: T | undefined,
  empty: T,
  notify: (next: T) => void,
) {
  const controlled = Object.hasOwn(getCurrentInstance()!.vnode.props ?? {}, key)
  const local = shallowRef<T>(initial ?? empty)
  const current = computed(() => resolveValue<T>(controlled, read(), local.value, empty))
  function change(next: T, element?: HTMLInputElement | HTMLTextAreaElement) {
    if (!controlled) local.value = next
    notify(next)
    if (controlled && element) {
      void nextTick(() => {
        if (key === 'checked' && 'checked' in element) element.checked = Boolean(current.value)
        else if (element.value !== String(current.value ?? ''))
          element.value = String(current.value ?? '')
      })
    }
  }
  return { current, change }
}

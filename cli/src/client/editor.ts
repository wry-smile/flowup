import type { HydrateStore } from './hydrate.core'
import { nodeDefaults, type ValidationRules } from './validation'

export type EditorData<T extends object, R> = Omit<
  HydrateStore<T, R>,
  'hydrate' | 'commit' | 'reset'
>

export interface EditorSession<T extends object, R> {
  readonly node: Readonly<Partial<T>>
  readonly target: HTMLElement
  readonly data: EditorData<T, R>
  readonly signal: AbortSignal
}

export interface EditorHooks<T extends object, R> {
  rules?: ValidationRules<NoInfer<T>>
  target?: string | (() => HTMLElement | null)
  prepare?: (session: EditorSession<T, R>) => void
  save?: (session: EditorSession<T, R>) => void
  cancel?: (session: EditorSession<T, R>) => void
}

export function createEditor<T extends object, R>(
  defaults: T,
  options: EditorHooks<T, R>,
  selector: string,
  createStore: (defaults: T) => HydrateStore<T, R>,
  mount: (session: EditorSession<T, R>) => () => void,
) {
  let active: { node: Partial<T>; finish(action?: 'save' | 'cancel'): void } | undefined

  function oneditprepare(this: Partial<T>) {
    active?.finish()
    const target =
      typeof options.target === 'function'
        ? options.target()
        : document.querySelector<HTMLElement>(options.target ?? selector)
    if (!target) throw new Error('Flowup node editor mount target was not found.')
    const controller = new AbortController()
    const store = createStore(defaults)
    const { state, refs, get, set, patch, getSnapshot } = store
    const data = { state, refs, get, set, patch, getSnapshot }
    const session = { node: this, target, data, signal: controller.signal }
    let unmount: (() => void) | undefined
    const finish = (action?: 'save' | 'cancel') => {
      active = undefined
      try {
        if (action === 'save') {
          store.commit(this)
          options.save?.(session)
        } else if (action === 'cancel') options.cancel?.(session)
      } finally {
        controller.abort()
        unmount?.()
      }
    }
    try {
      store.hydrate(this)
      options.prepare?.(session)
      unmount = mount(session)
      active = { node: this, finish }
    } catch (error) {
      finish()
      throw error
    }
  }

  return {
    defaults: nodeDefaults(defaults, options.rules),
    oneditprepare,
    oneditsave(this: Partial<T>) {
      if (active?.node === this) active.finish('save')
    },
    oneditcancel(this: Partial<T>) {
      if (active?.node === this) active.finish('cancel')
    },
  }
}

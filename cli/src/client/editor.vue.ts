import { createApp, inject, type Component, type InjectionKey } from 'vue'
import { createVueHydrateStore, type VueHydrateRefs } from './hydrate.vue'
import {
  createEditor,
  type EditorHooks,
  type EditorData as Data,
  type EditorSession as Session,
} from './editor'
export type EditorSession<T extends object> = Session<T, VueHydrateRefs<T>>

export type EditorData<T extends object> = Data<T, VueHydrateRefs<T>>
export function defineData<T extends object>(defaults: T) {
  const key: InjectionKey<EditorData<T>> = Symbol('flowup.data')
  function useData() {
    const data = inject(key)
    if (!data) throw new Error('useData requires a matching Vue editor provider.')
    return data
  }
  return { defaults, key, useData }
}

export interface EditorOptions<T extends object> extends EditorHooks<T, VueHydrateRefs<T>> {
  data: ReturnType<typeof defineData<T>>
  component: Component
}
export function defineEditor<T extends object>(options: EditorOptions<T>) {
  return createEditor(
    options.data.defaults,
    options,
    '#dialog-form .flowup-vue-root',
    createVueHydrateStore,
    session => {
      const app = createApp(options.component)
      app.provide(options.data.key, session.data)
      app.mount(session.target)
      return () => app.unmount()
    },
  )
}

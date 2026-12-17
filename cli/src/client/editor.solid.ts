import { untrack } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
import type { defineData } from './data.solid'
import { createSolidHydrateStore, type SolidHydrateRefs } from './hydrate.solid'
import { createEditor, type EditorHooks, type EditorSession as Session } from './editor'
export type EditorSession<T extends object> = Session<T, SolidHydrateRefs<T>>

export interface EditorOptions<T extends object> extends EditorHooks<T, SolidHydrateRefs<T>> {
  data: ReturnType<typeof defineData<T>>
  component: (session: EditorSession<T>) => JSX.Element
}
export function defineEditor<T extends object>(options: EditorOptions<T>) {
  return createEditor(
    options.data.defaults,
    options,
    '#dialog-form .flowup-solid-root',
    createSolidHydrateStore,
    session => {
      const dispose = render(
        () =>
          options.data.Provider({
            value: session.data,
            get children() {
              return untrack(() => options.component(session))
            },
          }),
        session.target,
      )
      return dispose
    },
  )
}

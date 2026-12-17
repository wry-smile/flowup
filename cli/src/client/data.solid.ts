import { createContext, useContext } from 'solid-js'
import type { EditorData as Data } from './editor'
import type { SolidHydrateRefs } from './hydrate.solid'
export type EditorData<T extends object> = Data<T, SolidHydrateRefs<T>>
export function defineData<T extends object>(defaults: T) {
  const Provider = createContext<EditorData<T>>()
  return { defaults, Provider, useData: () => useContext(Provider) }
}

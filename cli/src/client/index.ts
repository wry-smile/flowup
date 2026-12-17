export { createHydrateStore, HydrateStore } from './hydrate'
export { createClientI18n } from './i18n'

declare const __FLOWUP_RESOURCE_BASE__: string

/** Resolve a file in this entry's resources directory relative to the editor. */
export function resourceUrl(file: string): string {
  if (typeof __FLOWUP_RESOURCE_BASE__ === 'undefined')
    throw new Error('resourceUrl requires a Flowup editor build.')
  return __FLOWUP_RESOURCE_BASE__ + '/' + file.replace(/^\/+/, '')
}

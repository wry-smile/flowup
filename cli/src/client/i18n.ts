import type { EditorRED } from 'node-red'

// Replaced separately for each editor bundle by Flowup.
declare const __FLOWUP_I18N_NAMESPACE__: string

export function createClientI18n(red: Pick<EditorRED, '_'>, messageRoot: string) {
  if (typeof __FLOWUP_I18N_NAMESPACE__ === 'undefined')
    throw new Error('createClientI18n requires a Flowup editor build.')
  const prefix = __FLOWUP_I18N_NAMESPACE__ + ':' + messageRoot + '.'
  return (key: string, params?: Record<string, string | number>): string =>
    red._(prefix + key, params)
}

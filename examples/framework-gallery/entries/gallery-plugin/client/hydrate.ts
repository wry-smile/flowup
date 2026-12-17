import { PLUGIN_I18N_ROOT } from '../constant'
import { defineData, type ValidationRules } from '@wry-smile/flowup/client/solid'
import { createClientI18n } from '@wry-smile/flowup/client'
import type { FrameworkGalleryGalleryPluginProperties } from '../types'

export const $t = createClientI18n(RED, PLUGIN_I18N_ROOT)

export const DEFAULT_HYDRATE_STATE: FrameworkGalleryGalleryPluginProperties = {
  name: undefined,
  framework: 'Solid',
  mode: 'normal',
  enabled: true,
  price: 12,
  quantity: 2,
  items: ['Solid', 'Vue', 'React'],
}

export const data = defineData(DEFAULT_HYDRATE_STATE)
export const { useData } = data
export const rules: ValidationRules<FrameworkGalleryGalleryPluginProperties> = {
  quantity: {
    required: true,
    validate: value =>
      Number.isInteger(value) && value > 0 ? undefined : 'Enter a positive integer.',
  },
}

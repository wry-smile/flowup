import { createClientI18n } from '@wry-smile/flowup/client'
import { defineData, type ValidationRules } from '@wry-smile/flowup/client/vue'
import { PLUGIN_I18N_ROOT } from '../constant'
import type { SimplePluginProperties } from '../types'

export const $t = createClientI18n(RED, PLUGIN_I18N_ROOT)

export const DEFAULT_HYDRATE_STATE: SimplePluginProperties = {
  name: undefined,
  framework: 'Vue',
  mode: 'normal',
  enabled: true,
  price: 12,
  quantity: 2,
  items: ['Vue', 'React', 'Solid'],
}

export const data = defineData(DEFAULT_HYDRATE_STATE)
export const { useData } = data
export const rules: ValidationRules<SimplePluginProperties> = {
  quantity: {
    required: true,
    validate: value =>
      Number.isInteger(value) && value > 0 ? undefined : 'Enter a positive integer.',
  },
}
